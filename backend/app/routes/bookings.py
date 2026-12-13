from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models.booking import Booking
from app.models.user import User
from app.schemas.booking import BookTicketsRequest, BookingResponse
from app.services.booking_service import (
    book_event_tickets,
    cancel_booking,
    list_user_bookings,
)

router = APIRouter(tags=["Bookings"])


@router.post(
    "/api/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Book tickets for an upcoming event",
)
def book_tickets(
    event_id: int,
    payload: BookTicketsRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Booking:
    return book_event_tickets(
        db,
        user_id=current_user.id,
        event_id=event_id,
        tickets=payload.tickets,
    )


@router.get(
    "/api/bookings/me",
    response_model=list[BookingResponse],
    summary="Get the authenticated user's bookings",
)
def get_my_bookings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Booking]:
    return list_user_bookings(db, user_id=current_user.id)


@router.post(
    "/api/bookings/{booking_id}/cancel",
    response_model=BookingResponse,
    summary="Cancel a confirmed booking owned by the authenticated user",
)
def cancel_my_booking(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Booking:
    return cancel_booking(db, user_id=current_user.id, booking_id=booking_id)
