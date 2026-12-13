from datetime import datetime, timezone

from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column, validates

from app.database import Base, UTCDateTime
from app.utils.money import cents_to_decimal


class Event(Base):
    """Event listing available for ticket booking."""

    __tablename__ = "events"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    event_code: Mapped[str] = mapped_column(String(64), nullable=False)
    event_code_normalized: Mapped[str] = mapped_column(
        String(64), unique=True, index=True, nullable=False
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    venue: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    event_datetime: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False, index=True)
    ticket_price_cents: Mapped[int] = mapped_column(Integer, nullable=False)
    available_seats: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        UTCDateTime,
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        UTCDateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    @validates("event_code")
    def _sync_normalized_event_code(self, _key: str, value: str) -> str:
        cleaned = value.strip()
        self.event_code_normalized = cleaned.lower()
        return cleaned

    @property
    def ticket_price(self) -> float:
        return float(cents_to_decimal(self.ticket_price_cents))
