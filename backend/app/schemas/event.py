from datetime import datetime, timezone
from decimal import Decimal
from typing import Annotated, Any

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    field_validator,
)

from app.utils.money import parse_money_amount


def _strip_non_empty(value: str) -> str:
    stripped = value.strip()
    if not stripped:
        raise ValueError("Value must not be empty")
    return stripped


def _require_strict_int(value: Any) -> int:
    if type(value) is not int:
        raise ValueError("Value must be an integer")
    return value


def _normalize_utc_future_datetime(value: datetime) -> datetime:
    dt = value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)
    if dt <= datetime.now(timezone.utc):
        raise ValueError("Event date and time must be in the future")
    return dt


NonEmptyStr = Annotated[str, AfterValidator(_strip_non_empty)]
PositivePrice = Annotated[
    Decimal,
    BeforeValidator(lambda v: parse_money_amount(v, allow_zero=False)),
]
StrictNonNegativeInt = Annotated[int, BeforeValidator(_require_strict_int), Field(ge=0)]
StrictPositiveInt = Annotated[int, BeforeValidator(_require_strict_int), Field(ge=1)]


class EventCreateRequest(BaseModel):
    """Payload to create a new event (admin only)."""

    event_code: NonEmptyStr = Field(..., max_length=64)
    name: NonEmptyStr = Field(..., max_length=200)
    venue: NonEmptyStr = Field(..., max_length=200)
    category: NonEmptyStr = Field(..., max_length=100)
    event_datetime: datetime
    ticket_price: PositivePrice
    available_seats: StrictNonNegativeInt

    @field_validator("event_datetime")
    @classmethod
    def validate_future_datetime(cls, value: datetime) -> datetime:
        return _normalize_utc_future_datetime(value)


class EventUpdateRequest(BaseModel):
    """Payload to update an existing event (admin only)."""

    event_code: NonEmptyStr | None = Field(default=None, max_length=64)
    name: NonEmptyStr | None = Field(default=None, max_length=200)
    venue: NonEmptyStr | None = Field(default=None, max_length=200)
    category: NonEmptyStr | None = Field(default=None, max_length=100)
    event_datetime: datetime | None = None
    ticket_price: PositivePrice | None = None
    available_seats: StrictNonNegativeInt | None = None

    @field_validator("event_datetime")
    @classmethod
    def validate_future_datetime(cls, value: datetime | None) -> datetime | None:
        if value is None:
            return None
        return _normalize_utc_future_datetime(value)


class AddSeatsRequest(BaseModel):
    """Payload to add seats to an event (admin only)."""

    seats: StrictPositiveInt


class EventResponse(BaseModel):
    """Event details returned by the API."""

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: float
    available_seats: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
