from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.booking import BookingStatus
from app.utils.validators import StrictPositiveInt


class BookTicketsRequest(BaseModel):
    """Payload for booking tickets for an event."""

    tickets: StrictPositiveInt


class BookingEventSummary(BaseModel):
    """Embedded event snapshot returned with a user's booking."""

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: float

    model_config = ConfigDict(from_attributes=True)


class BookingResponse(BaseModel):
    """Booking details returned by the API."""

    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: float
    status: BookingStatus
    booked_at: datetime
    cancelled_at: datetime | None
    event: BookingEventSummary

    model_config = ConfigDict(from_attributes=True)
