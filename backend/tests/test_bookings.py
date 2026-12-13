from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.schemas.auth import UserRegisterRequest
from app.services.auth_service import build_token_response, register_user
from app.services.booking_service import book_event_tickets, cancel_booking


def _create_future_event(
    client: TestClient,
    admin_headers: dict[str, str],
    *,
    event_code: str = "EVT-BOOK-1",
    ticket_price: float = 19.99,
    available_seats: int = 10,
    days_ahead: int = 5,
) -> dict:
    res = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "event_code": event_code,
            "name": "Concert Live",
            "venue": "Main Arena",
            "category": "Music",
            "event_datetime": (datetime.now(timezone.utc) + timedelta(days=days_ahead)).isoformat(),
            "ticket_price": ticket_price,
            "available_seats": available_seats,
        },
    )
    assert res.status_code == 201, res.text
    return res.json()


def test_booking_endpoints_require_authentication(client: TestClient) -> None:
    assert client.post("/api/events/1/book", json={"tickets": 1}).status_code == 401
    assert client.get("/api/bookings/me").status_code == 401
    assert client.post("/api/bookings/1/cancel").status_code == 401


def test_book_tickets_success_decreases_seats_and_preserves_price_snapshot(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    ev = _create_future_event(
        client,
        admin_headers,
        event_code="EVT-SNAP",
        ticket_price=19.99,
        available_seats=10,
    )

    book_res = client.post(
        f"/api/events/{ev['id']}/book",
        headers=user_headers,
        json={"tickets": 3},
    )
    assert book_res.status_code == 201
    booking = book_res.json()
    assert booking["event_id"] == ev["id"]
    assert booking["tickets"] == 3
    assert booking["total_price"] == 59.97
    assert booking["status"] == "confirmed"
    assert booking["booked_at"] is not None
    assert booking["cancelled_at"] is None

    # Available seats decreased
    events_res = client.get("/api/events", headers=user_headers)
    assert events_res.json()[0]["available_seats"] == 7

    # Admin updates price later; existing booking total_price remains unchanged
    client.put(
        f"/api/events/{ev['id']}",
        headers=admin_headers,
        json={"ticket_price": 99.99},
    )
    my_bookings = client.get("/api/bookings/me", headers=user_headers).json()
    assert len(my_bookings) == 1
    assert my_bookings[0]["total_price"] == 59.97


def test_book_tickets_rejects_invalid_quantities_without_modifying_seats(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    ev = _create_future_event(client, admin_headers, event_code="EVT-QTY", available_seats=12)

    for bad_qty in [0, -2, True, False, 2.5, "2", None]:
        res = client.post(
            f"/api/events/{ev['id']}/book",
            headers=user_headers,
            json={"tickets": bad_qty},
        )
        assert res.status_code == 422

    # Empty body
    assert client.post(f"/api/events/{ev['id']}/book", headers=user_headers, json={}).status_code == 422

    # Seats remain untouched
    events = client.get("/api/events", headers=user_headers).json()
    assert events[0]["available_seats"] == 12


def test_book_tickets_rejects_insufficient_seats_without_modifying_seats(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    ev = _create_future_event(client, admin_headers, event_code="EVT-FULL", available_seats=4)

    res = client.post(
        f"/api/events/{ev['id']}/book",
        headers=user_headers,
        json={"tickets": 5},
    )
    assert res.status_code == 409

    events = client.get("/api/events", headers=user_headers).json()
    assert events[0]["available_seats"] == 4


def test_book_tickets_rejects_past_and_missing_events(
    client: TestClient,
    db_session: Session,
    user_headers: dict[str, str],
) -> None:
    past_event = Event(
        event_code="EVT-OLD",
        name="Past Gig",
        venue="Old Venue",
        category="Music",
        event_datetime=datetime.now(timezone.utc) - timedelta(hours=3),
        ticket_price_cents=2500,
        available_seats=20,
    )
    db_session.add(past_event)
    db_session.commit()
    db_session.refresh(past_event)

    past_res = client.post(
        f"/api/events/{past_event.id}/book",
        headers=user_headers,
        json={"tickets": 1},
    )
    assert past_res.status_code == 400

    db_session.refresh(past_event)
    assert past_event.available_seats == 20

    missing_res = client.post(
        "/api/events/99999/book",
        headers=user_headers,
        json={"tickets": 1},
    )
    assert missing_res.status_code == 404


def test_get_my_bookings_returns_only_owners_bookings(
    client: TestClient,
    db_session: Session,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    ev = _create_future_event(client, admin_headers, event_code="EVT-ME", available_seats=20)
    other_user = register_user(
        db_session,
        UserRegisterRequest(
            name="Other User",
            email="other@example.com",
            password="OtherPassword123!",
        ),
    )
    other_headers = {
        "Authorization": f"Bearer {build_token_response(other_user).access_token}"
    }

    client.post(f"/api/events/{ev['id']}/book", headers=user_headers, json={"tickets": 2})
    client.post(f"/api/events/{ev['id']}/book", headers=other_headers, json={"tickets": 4})

    mine = client.get("/api/bookings/me", headers=user_headers)
    assert mine.status_code == 200
    data = mine.json()
    assert len(data) == 1
    assert data[0]["tickets"] == 2
    assert data[0]["event"]["event_code"] == "EVT-ME"


def test_cancel_booking_restores_seats_and_preserves_history(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    ev = _create_future_event(client, admin_headers, event_code="EVT-CANCEL", available_seats=10)
    booking = client.post(
        f"/api/events/{ev['id']}/book",
        headers=user_headers,
        json={"tickets": 4},
    ).json()

    cancel_res = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert cancel_res.status_code == 200
    cancelled = cancel_res.json()
    assert cancelled["status"] == "cancelled"
    assert cancelled["cancelled_at"] is not None

    # Seats restored
    events = client.get("/api/events", headers=user_headers).json()
    assert events[0]["available_seats"] == 10

    # History still contains the cancelled booking
    history = client.get("/api/bookings/me", headers=user_headers).json()
    assert len(history) == 1
    assert history[0]["status"] == "cancelled"


def test_cancel_booking_only_owner_allowed(
    client: TestClient,
    db_session: Session,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    ev = _create_future_event(client, admin_headers, event_code="EVT-OWN", available_seats=10)
    booking = client.post(
        f"/api/events/{ev['id']}/book",
        headers=user_headers,
        json={"tickets": 2},
    ).json()

    attacker = register_user(
        db_session,
        UserRegisterRequest(
            name="Attacker",
            email="attacker@example.com",
            password="AttackerPassword123!",
        ),
    )
    attacker_headers = {
        "Authorization": f"Bearer {build_token_response(attacker).access_token}"
    }

    assert (
        client.post(
            f"/api/bookings/{booking['id']}/cancel",
            headers=attacker_headers,
        ).status_code
        == 403
    )
    # Even admin cannot cancel another user's booking
    assert (
        client.post(
            f"/api/bookings/{booking['id']}/cancel",
            headers=admin_headers,
        ).status_code
        == 403
    )

    events = client.get("/api/events", headers=user_headers).json()
    assert events[0]["available_seats"] == 8


def test_cancel_booking_rejects_past_event(
    client: TestClient,
    db_session: Session,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    ev = _create_future_event(client, admin_headers, event_code="EVT-STARTED", available_seats=10)
    booking = client.post(
        f"/api/events/{ev['id']}/book",
        headers=user_headers,
        json={"tickets": 2},
    ).json()

    # Simulate event starting/passing
    event_obj = db_session.get(Event, ev["id"])
    assert event_obj is not None
    event_obj.event_datetime = datetime.now(timezone.utc) - timedelta(minutes=10)
    db_session.commit()

    res = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert res.status_code == 400

    db_session.refresh(event_obj)
    assert event_obj.available_seats == 8


def test_cancel_booking_prevents_double_cancellation(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    ev = _create_future_event(client, admin_headers, event_code="EVT-DBL", available_seats=10)
    booking = client.post(
        f"/api/events/{ev['id']}/book",
        headers=user_headers,
        json={"tickets": 3},
    ).json()

    first = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert first.status_code == 200

    second = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)
    assert second.status_code == 409

    # Seats only restored once (back to 10, not 13)
    events = client.get("/api/events", headers=user_headers).json()
    assert events[0]["available_seats"] == 10


def test_delete_event_with_existing_bookings_rejected_to_preserve_history(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    ev = _create_future_event(client, admin_headers, event_code="EVT-KEEP", available_seats=10)
    client.post(f"/api/events/{ev['id']}/book", headers=user_headers, json={"tickets": 1})

    del_res = client.delete(f"/api/events/{ev['id']}", headers=admin_headers)
    assert del_res.status_code == 409

    history = client.get("/api/bookings/me", headers=user_headers).json()
    assert len(history) == 1
    assert history[0]["event"]["event_code"] == "EVT-KEEP"


def test_concurrent_booking_prevents_overbooking(
    db_session_factory,
    regular_user,
    admin_user,
) -> None:
    with db_session_factory() as db:
        ev = Event(
            event_code="EVT-CONC",
            name="Hot Show",
            venue="Arena",
            category="Music",
            event_datetime=datetime.now(timezone.utc) + timedelta(days=5),
            ticket_price_cents=5000,
            available_seats=5,
        )
        db.add(ev)
        db.commit()
        db.refresh(ev)
        event_id = ev.id

    def attempt_book() -> bool:
        with db_session_factory() as thread_db:
            try:
                book_event_tickets(thread_db, user_id=regular_user.id, event_id=event_id, tickets=2)
                return True
            except Exception:
                return False

    with ThreadPoolExecutor(max_workers=10) as pool:
        results = list(pool.map(lambda _: attempt_book(), range(10)))

    successes = sum(1 for ok in results if ok)
    assert successes == 2

    with db_session_factory() as verify_db:
        refreshed = verify_db.get(Event, event_id)
        assert refreshed is not None
        assert refreshed.available_seats == 1
        bookings = list(
            verify_db.scalars(
                select(Booking).where(
                    Booking.event_id == event_id,
                    Booking.status == BookingStatus.CONFIRMED,
                )
            ).all()
        )
        assert len(bookings) == 2
        assert sum(b.tickets for b in bookings) == 4


def test_concurrent_cancellation_prevents_double_seat_restoration(
    db_session_factory,
    regular_user,
) -> None:
    with db_session_factory() as db:
        ev = Event(
            event_code="EVT-CONC-CANCEL",
            name="Cancel Race Show",
            venue="Hall",
            category="Theater",
            event_datetime=datetime.now(timezone.utc) + timedelta(days=5),
            ticket_price_cents=3000,
            available_seats=10,
        )
        db.add(ev)
        db.commit()
        db.refresh(ev)
        booking = book_event_tickets(db, user_id=regular_user.id, event_id=ev.id, tickets=3)
        event_id = ev.id
        booking_id = booking.id

    def attempt_cancel() -> bool:
        with db_session_factory() as thread_db:
            try:
                cancel_booking(thread_db, user_id=regular_user.id, booking_id=booking_id)
                return True
            except Exception:
                return False

    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(lambda _: attempt_cancel(), range(6)))

    assert sum(1 for ok in results if ok) == 1

    with db_session_factory() as verify_db:
        refreshed = verify_db.get(Event, event_id)
        assert refreshed is not None
        assert refreshed.available_seats == 10
