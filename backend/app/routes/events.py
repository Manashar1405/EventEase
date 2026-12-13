from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from pydantic import BeforeValidator
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user, require_admin
from app.models.event import Event
from app.models.user import User
from app.schemas.event import (
    AddSeatsRequest,
    EventCreateRequest,
    EventResponse,
    EventUpdateRequest,
)
from app.services.event_service import (
    add_seats,
    create_event,
    delete_event,
    list_upcoming_events,
    search_events,
    update_event,
)
from app.utils.money import parse_money_amount

router = APIRouter(prefix="/api/events", tags=["Events"])

NonNegativePriceQuery = Annotated[
    Decimal,
    BeforeValidator(lambda v: parse_money_amount(v, allow_zero=True)),
]


@router.get(
    "",
    response_model=list[EventResponse],
    summary="List upcoming events",
)
def get_upcoming_events(
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Event]:
    return list_upcoming_events(db)


@router.get(
    "/search",
    response_model=list[EventResponse],
    summary="Search upcoming events by name, venue, category, date range, and price range",
)
def search_event_listings(
    name: str | None = Query(default=None),
    venue: str | None = Query(default=None),
    category: str | None = Query(default=None),
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    min_price: NonNegativePriceQuery | None = Query(default=None),
    max_price: NonNegativePriceQuery | None = Query(default=None),
    include_past: bool = Query(default=False),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Event]:
    return search_events(
        db,
        name=name,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
        include_past=include_past,
    )


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new event (Admin only)",
)
def create_new_event(
    payload: EventCreateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Event:
    return create_event(db, payload)


@router.put(
    "/{event_id}",
    response_model=EventResponse,
    summary="Update an existing event (Admin only)",
)
def update_existing_event(
    event_id: int,
    payload: EventUpdateRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Event:
    return update_event(db, event_id, payload)


@router.delete(
    "/{event_id}",
    summary="Delete an event without existing bookings (Admin only)",
)
def delete_existing_event(
    event_id: int,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    delete_event(db, event_id)
    return {"message": "Event deleted successfully"}


@router.post(
    "/{event_id}/add-seats",
    response_model=EventResponse,
    summary="Add available seats to an event (Admin only)",
)
def add_event_seats(
    event_id: int,
    payload: AddSeatsRequest,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Event:
    return add_seats(db, event_id, payload.seats)
