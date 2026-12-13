from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select, text, update
from sqlalchemy.orm import Session

from app.models.booking import Booking, BookingStatus
from app.models.event import Event


def _begin_immediate_if_sqlite(db: Session) -> None:
    """Acquire an immediate write lock on SQLite to prevent read-to-write deadlocks."""
    bind = db.get_bind()
    if bind is not None and bind.dialect.name == "sqlite":
        if db.in_transaction():
            db.rollback()
        db.execute(text("BEGIN IMMEDIATE"))


def book_event_tickets(
    db: Session,
    *,
    user_id: int,
    event_id: int,
    tickets: int,
) -> Booking:
    """Atomically reserve seats and create a confirmed booking."""
    now = datetime.now(timezone.utc)
    _begin_immediate_if_sqlite(db)

    try:
        event = db.get(Event, event_id)
        if event is None:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Event with id {event_id} not found",
            )

        if event.event_datetime <= now:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot book tickets for a past or already started event",
            )

        seat_update = db.execute(
            update(Event)
            .where(
                Event.id == event_id,
                Event.available_seats >= tickets,
                Event.event_datetime > now,
            )
            .values(
                available_seats=Event.available_seats - tickets,
                updated_at=now,
            )
        )
        if seat_update.rowcount == 0:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Not enough seats available for this event",
            )

        total_price_cents = event.ticket_price_cents * tickets
        booking = Booking(
            user_id=user_id,
            event_id=event_id,
            tickets=tickets,
            total_price_cents=total_price_cents,
            status=BookingStatus.CONFIRMED,
            booked_at=now,
        )
        db.add(booking)
        db.commit()
    except HTTPException:
        raise
    except Exception:
        db.rollback()
        raise

    db.refresh(booking)
    return booking


def list_user_bookings(db: Session, *, user_id: int) -> list[Booking]:
    """Return all bookings belonging to the given user, newest first."""
    stmt = (
        select(Booking)
        .where(Booking.user_id == user_id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
    )
    return list(db.scalars(stmt).all())


def cancel_booking(db: Session, *, user_id: int, booking_id: int) -> Booking:
    """Atomically cancel a booking before the event starts and restore seats."""
    now = datetime.now(timezone.utc)
    _begin_immediate_if_sqlite(db)

    try:
        booking = db.get(Booking, booking_id)
        if booking is None:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Booking with id {booking_id} not found",
            )

        if booking.user_id != user_id:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the booking owner can cancel this booking",
            )

        if booking.status == BookingStatus.CANCELLED:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Booking is already cancelled",
            )

        event = db.get(Event, booking.event_id)
        if event is None or event.event_datetime <= now:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot cancel a booking after the event has started",
            )

        cancel_update = db.execute(
            update(Booking)
            .where(
                Booking.id == booking_id,
                Booking.user_id == user_id,
                Booking.status == BookingStatus.CONFIRMED,
            )
            .values(
                status=BookingStatus.CANCELLED,
                cancelled_at=now,
            )
        )
        if cancel_update.rowcount == 0:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Booking is already cancelled",
            )

        db.execute(
            update(Event)
            .where(Event.id == booking.event_id)
            .values(
                available_seats=Event.available_seats + booking.tickets,
                updated_at=now,
            )
        )
        db.commit()
    except HTTPException:
        raise
    except Exception:
        db.rollback()
        raise

    db.expire_all()
    refreshed = db.get(Booking, booking_id)
    assert refreshed is not None
    return refreshed
