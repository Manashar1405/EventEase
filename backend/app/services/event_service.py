from datetime import date, datetime, time, timezone
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.booking import Booking
from app.models.event import Event
from app.schemas.event import EventCreateRequest, EventUpdateRequest
from app.utils.money import decimal_to_cents


def _normalize_event_code(code: str) -> str:
    return code.strip().lower()


def _parse_date_bound(raw: str, *, end_of_day: bool) -> datetime:
    """Parse an ISO date or datetime query parameter into a UTC datetime."""
    cleaned = raw.strip()
    try:
        if len(cleaned) == 10 and "T" not in cleaned and " " not in cleaned:
            parsed_date = date.fromisoformat(cleaned)
            bound_time = time(23, 59, 59, 999999) if end_of_day else time(0, 0, 0)
            return datetime.combine(parsed_date, bound_time, tzinfo=timezone.utc)
        parsed_dt = datetime.fromisoformat(cleaned.replace("Z", "+00:00"))
        if parsed_dt.tzinfo is None:
            return parsed_dt.replace(tzinfo=timezone.utc)
        return parsed_dt.astimezone(timezone.utc)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=f"Invalid date/datetime filter '{raw}'. Use ISO 8601 format.",
        ) from exc


def get_event_or_404(db: Session, event_id: int) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event with id {event_id} not found",
        )
    return event


def create_event(db: Session, payload: EventCreateRequest) -> Event:
    """Create a new event while enforcing unique event codes."""
    code_norm = _normalize_event_code(payload.event_code)
    existing = db.scalar(select(Event).where(Event.event_code_normalized == code_norm))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Event with code '{payload.event_code}' already exists",
        )

    event = Event(
        event_code=payload.event_code,
        event_code_normalized=code_norm,
        name=payload.name,
        venue=payload.venue,
        category=payload.category,
        event_datetime=payload.event_datetime,
        ticket_price_cents=decimal_to_cents(payload.ticket_price),
        available_seats=payload.available_seats,
    )
    db.add(event)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Event with code '{payload.event_code}' already exists",
        ) from exc
    db.refresh(event)
    return event


def list_upcoming_events(db: Session) -> list[Event]:
    """List upcoming events ordered chronologically."""
    now = datetime.now(timezone.utc)
    stmt = (
        select(Event)
        .where(Event.event_datetime > now)
        .order_by(Event.event_datetime.asc())
    )
    return list(db.scalars(stmt).all())


def search_events(
    db: Session,
    *,
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    include_past: bool = False,
) -> list[Event]:
    """Filter events by name, venue, category, date range, and price range."""
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="min_price cannot be greater than max_price",
        )

    stmt = select(Event)
    if not include_past:
        stmt = stmt.where(Event.event_datetime > datetime.now(timezone.utc))
    if name:
        stmt = stmt.where(Event.name.ilike(f"%{name.strip()}%"))
    if venue:
        stmt = stmt.where(Event.venue.ilike(f"%{venue.strip()}%"))
    if category:
        stmt = stmt.where(Event.category.ilike(f"%{category.strip()}%"))

    start_dt = _parse_date_bound(start_date, end_of_day=False) if start_date else None
    end_dt = _parse_date_bound(end_date, end_of_day=True) if end_date else None
    if start_dt and end_dt and start_dt > end_dt:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="start_date cannot be after end_date",
        )
    if start_dt:
        stmt = stmt.where(Event.event_datetime >= start_dt)
    if end_dt:
        stmt = stmt.where(Event.event_datetime <= end_dt)

    if min_price is not None:
        stmt = stmt.where(Event.ticket_price_cents >= decimal_to_cents(min_price))
    if max_price is not None:
        stmt = stmt.where(Event.ticket_price_cents <= decimal_to_cents(max_price))

    stmt = stmt.order_by(Event.event_datetime.asc())
    return list(db.scalars(stmt).all())


def update_event(db: Session, event_id: int, payload: EventUpdateRequest) -> Event:
    """Update event fields while enforcing unique event_code."""
    event = get_event_or_404(db, event_id)
    updates = payload.model_dump(exclude_unset=True)

    if "event_code" in updates:
        new_code = updates["event_code"]
        new_norm = _normalize_event_code(new_code)
        conflict = db.scalar(
            select(Event).where(
                Event.event_code_normalized == new_norm,
                Event.id != event_id,
            )
        )
        if conflict is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Event with code '{new_code}' already exists",
            )
        event.event_code = new_code
        event.event_code_normalized = new_norm

    if "name" in updates:
        event.name = updates["name"]
    if "venue" in updates:
        event.venue = updates["venue"]
    if "category" in updates:
        event.category = updates["category"]
    if "event_datetime" in updates:
        event.event_datetime = updates["event_datetime"]
    if "ticket_price" in updates:
        event.ticket_price_cents = decimal_to_cents(updates["ticket_price"])
    if "available_seats" in updates:
        event.available_seats = updates["available_seats"]

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate event code",
        ) from exc
    db.refresh(event)
    return event


def delete_event(db: Session, event_id: int) -> None:
    """Delete an event if it has no bookings; preserve booking history otherwise."""
    event = get_event_or_404(db, event_id)
    has_bookings = db.scalar(
        select(Booking.id).where(Booking.event_id == event_id).limit(1)
    )
    if has_bookings is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete event with existing bookings; booking history must be preserved",
        )
    try:
        db.delete(event)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete event with existing bookings; booking history must be preserved",
        ) from exc


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    """Atomically add seats to an existing event."""
    result = db.execute(
        update(Event)
        .where(Event.id == event_id)
        .values(
            available_seats=Event.available_seats + seats,
            updated_at=datetime.now(timezone.utc),
        )
    )
    if result.rowcount == 0:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event with id {event_id} not found",
        )
    db.commit()
    return get_event_or_404(db, event_id)
