from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.event import Event


def _future_iso(days: int = 7, hours: int = 0) -> str:
    dt = datetime.now(timezone.utc) + timedelta(days=days, hours=hours)
    return dt.isoformat()


def _create_sample_event(
    client: TestClient,
    admin_headers: dict[str, str],
    *,
    event_code: str = "EVT-101",
    name: str = "Tech Summit 2027",
    venue: str = "Bengaluru Convention Center",
    category: str = "Technology",
    days_ahead: int = 10,
    ticket_price: float = 49.99,
    available_seats: int = 100,
) -> dict:
    response = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "event_code": event_code,
            "name": name,
            "venue": venue,
            "category": category,
            "event_datetime": _future_iso(days=days_ahead),
            "ticket_price": ticket_price,
            "available_seats": available_seats,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_event_endpoints_require_authentication(client: TestClient) -> None:
    payload = {
        "event_code": "EVT-AUTH",
        "name": "No Auth Event",
        "venue": "Hall A",
        "category": "Music",
        "event_datetime": _future_iso(5),
        "ticket_price": 25.0,
        "available_seats": 50,
    }
    assert client.get("/api/events").status_code == 401
    assert client.get("/api/events/search").status_code == 401
    assert client.post("/api/events", json=payload).status_code == 401
    assert client.put("/api/events/1", json={"name": "Updated"}).status_code == 401
    assert client.delete("/api/events/1").status_code == 401
    assert client.post("/api/events/1/add-seats", json={"seats": 10}).status_code == 401


def test_create_event_admin_only(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    payload = {
        "event_code": "EVT-001",
        "name": "Indie Night",
        "venue": "Indiranagar Arena",
        "category": "Music",
        "event_datetime": _future_iso(7),
        "ticket_price": 29.95,
        "available_seats": 120,
    }

    user_res = client.post("/api/events", headers=user_headers, json=payload)
    assert user_res.status_code == 403

    admin_res = client.post("/api/events", headers=admin_headers, json=payload)
    assert admin_res.status_code == 201
    data = admin_res.json()
    assert data["id"] > 0
    assert data["event_code"] == "EVT-001"
    assert data["name"] == "Indie Night"
    assert data["venue"] == "Indiranagar Arena"
    assert data["category"] == "Music"
    assert data["ticket_price"] == 29.95
    assert data["available_seats"] == 120
    assert data["event_datetime"].endswith("+00:00") or data["event_datetime"].endswith("Z")


def test_create_event_rejects_duplicate_event_code(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    _create_sample_event(client, admin_headers, event_code="EVT-DUP")

    dup_res = client.post(
        "/api/events",
        headers=admin_headers,
        json={
            "event_code": "evt-dup",
            "name": "Duplicate Event",
            "venue": "Other Venue",
            "category": "Art",
            "event_datetime": _future_iso(12),
            "ticket_price": 15.0,
            "available_seats": 30,
        },
    )
    assert dup_res.status_code == 409


def test_create_event_validates_price_date_and_seats(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    base = {
        "event_code": "EVT-VAL",
        "name": "Validation Event",
        "venue": "Main Hall",
        "category": "Conference",
        "event_datetime": _future_iso(5),
        "ticket_price": 20.0,
        "available_seats": 10,
    }

    # Negative and zero price
    assert client.post("/api/events", headers=admin_headers, json={**base, "ticket_price": -5}).status_code == 422
    assert client.post("/api/events", headers=admin_headers, json={**base, "ticket_price": 0}).status_code == 422

    # More than 2 decimal places
    assert client.post("/api/events", headers=admin_headers, json={**base, "ticket_price": 19.999}).status_code == 422

    # Past date
    past_dt = (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()
    assert client.post("/api/events", headers=admin_headers, json={**base, "event_datetime": past_dt}).status_code == 422

    # Invalid seats (negative, bool, float)
    assert client.post("/api/events", headers=admin_headers, json={**base, "available_seats": -1}).status_code == 422
    assert client.post("/api/events", headers=admin_headers, json={**base, "available_seats": True}).status_code == 422
    assert client.post("/api/events", headers=admin_headers, json={**base, "available_seats": 5.5}).status_code == 422


def test_list_upcoming_events_excludes_past_and_orders_chronologically(
    client: TestClient,
    db_session: Session,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    past_event = Event(
        event_code="EVT-PAST",
        name="Yesterday Show",
        venue="Old Hall",
        category="Music",
        event_datetime=datetime.now(timezone.utc) - timedelta(days=1),
        ticket_price_cents=1500,
        available_seats=40,
    )
    db_session.add(past_event)
    db_session.commit()

    _create_sample_event(client, admin_headers, event_code="EVT-LATER", name="Later Event", days_ahead=20)
    _create_sample_event(client, admin_headers, event_code="EVT-SOONER", name="Sooner Event", days_ahead=3)

    res = client.get("/api/events", headers=user_headers)
    assert res.status_code == 200
    events = res.json()
    codes = [e["event_code"] for e in events]
    assert codes == ["EVT-SOONER", "EVT-LATER"]


def test_search_events_with_filters(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    _create_sample_event(
        client,
        admin_headers,
        event_code="EVT-JAZZ",
        name="Midnight Jazz Gala",
        venue="Blue Note Mumbai",
        category="Music",
        days_ahead=5,
        ticket_price=40.0,
    )
    _create_sample_event(
        client,
        admin_headers,
        event_code="EVT-PY",
        name="PyCon India",
        venue="Hyderabad Expo",
        category="Technology",
        days_ahead=15,
        ticket_price=120.0,
    )
    _create_sample_event(
        client,
        admin_headers,
        event_code="EVT-COM",
        name="Standup Night",
        venue="Mumbai Comedy Club",
        category="Comedy",
        days_ahead=25,
        ticket_price=25.0,
    )

    # Filter by name
    by_name = client.get("/api/events/search?name=jazz", headers=user_headers)
    assert by_name.status_code == 200
    assert [e["event_code"] for e in by_name.json()] == ["EVT-JAZZ"]

    # Filter by venue
    by_venue = client.get("/api/events/search?venue=mumbai", headers=user_headers)
    assert by_venue.status_code == 200
    assert [e["event_code"] for e in by_venue.json()] == ["EVT-JAZZ", "EVT-COM"]

    # Filter by category
    by_cat = client.get("/api/events/search?category=technology", headers=user_headers)
    assert by_cat.status_code == 200
    assert [e["event_code"] for e in by_cat.json()] == ["EVT-PY"]

    # Filter by price range
    by_price = client.get("/api/events/search?min_price=30&max_price=100", headers=user_headers)
    assert by_price.status_code == 200
    assert [e["event_code"] for e in by_price.json()] == ["EVT-JAZZ"]

    # Filter by date range
    start = (datetime.now(timezone.utc) + timedelta(days=10)).date().isoformat()
    end = (datetime.now(timezone.utc) + timedelta(days=20)).date().isoformat()
    by_date = client.get(
        f"/api/events/search?start_date={start}&end_date={end}",
        headers=user_headers,
    )
    assert by_date.status_code == 200
    assert [e["event_code"] for e in by_date.json()] == ["EVT-PY"]

    # Invalid price range
    bad_range = client.get("/api/events/search?min_price=100&max_price=50", headers=user_headers)
    assert bad_range.status_code == 422


def test_update_event_admin_only_and_duplicate_code_rejected(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    ev1 = _create_sample_event(client, admin_headers, event_code="EVT-U1", name="Event One")
    ev2 = _create_sample_event(client, admin_headers, event_code="EVT-U2", name="Event Two")

    # Regular user forbidden
    assert (
        client.put(f"/api/events/{ev1['id']}", headers=user_headers, json={"name": "Nope"}).status_code
        == 403
    )

    # Duplicate code against another event
    dup_update = client.put(
        f"/api/events/{ev2['id']}",
        headers=admin_headers,
        json={"event_code": "evt-u1"},
    )
    assert dup_update.status_code == 409

    # Valid partial/full update keeping own code
    ok_update = client.put(
        f"/api/events/{ev1['id']}",
        headers=admin_headers,
        json={
            "event_code": "EVT-U1",
            "name": "Event One Updated",
            "ticket_price": 75.50,
            "available_seats": 200,
        },
    )
    assert ok_update.status_code == 200
    updated = ok_update.json()
    assert updated["name"] == "Event One Updated"
    assert updated["ticket_price"] == 75.5
    assert updated["available_seats"] == 200

    # Non-existent event
    assert client.put("/api/events/99999", headers=admin_headers, json={"name": "Ghost"}).status_code == 404


def test_delete_event_admin_only_without_bookings(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    ev = _create_sample_event(client, admin_headers, event_code="EVT-DEL")

    assert client.delete(f"/api/events/{ev['id']}", headers=user_headers).status_code == 403

    del_res = client.delete(f"/api/events/{ev['id']}", headers=admin_headers)
    assert del_res.status_code == 200

    # Deleted event no longer appears or can be updated
    assert client.put(f"/api/events/{ev['id']}", headers=admin_headers, json={"name": "X"}).status_code == 404


def test_add_seats_admin_only_and_validates_quantity(
    client: TestClient,
    user_headers: dict[str, str],
    admin_headers: dict[str, str],
) -> None:
    ev = _create_sample_event(client, admin_headers, event_code="EVT-SEATS", available_seats=50)

    assert (
        client.post(f"/api/events/{ev['id']}/add-seats", headers=user_headers, json={"seats": 10}).status_code
        == 403
    )

    # Invalid quantities
    for bad in [0, -3, True, 2.5, "10"]:
        res = client.post(
            f"/api/events/{ev['id']}/add-seats",
            headers=admin_headers,
            json={"seats": bad},
        )
        assert res.status_code == 422

    ok_res = client.post(
        f"/api/events/{ev['id']}/add-seats",
        headers=admin_headers,
        json={"seats": 25},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["available_seats"] == 75
