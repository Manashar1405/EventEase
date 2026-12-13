from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import SessionLocal, init_db
from app.models.event import Event


def seed_demo_data(db: Session) -> int:
    """Insert sample upcoming events if their event codes do not already exist."""
    now = datetime.now(timezone.utc)
    demo_events = [
        Event(
            event_code="EVT-DEMO-101",
            name="IndiRock Live at Palace Grounds",
            venue="Bengaluru Palace Grounds",
            category="Music",
            event_datetime=now + timedelta(days=7),
            ticket_price_cents=4999,
            available_seats=150,
        ),
        Event(
            event_code="EVT-DEMO-102",
            name="Cloud & AI Builders Summit",
            venue="Hyderabad International Convention Centre",
            category="Technology",
            event_datetime=now + timedelta(days=14),
            ticket_price_cents=12900,
            available_seats=200,
        ),
        Event(
            event_code="EVT-DEMO-103",
            name="Midnight Comedy Showcase",
            venue="Habitat Comedy Club, Mumbai",
            category="Comedy",
            event_datetime=now + timedelta(days=21),
            ticket_price_cents=2550,
            available_seats=80,
        ),
        Event(
            event_code="EVT-DEMO-104",
            name="Craftsmanship & Clean Code Workshop",
            venue="Incubyte Studio, Pune",
            category="Workshop",
            event_datetime=now + timedelta(days=28),
            ticket_price_cents=7500,
            available_seats=40,
        ),
    ]

    inserted = 0
    for event in demo_events:
        exists = db.scalar(
            select(Event.id).where(Event.event_code_normalized == event.event_code_normalized)
        )
        if exists is None:
            db.add(event)
            inserted += 1

    db.commit()
    return inserted


def main() -> int:
    init_db()
    with SessionLocal() as db:
        count = seed_demo_data(db)
    print(f"Seeded {count} demo event(s).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
