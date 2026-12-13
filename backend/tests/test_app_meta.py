from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.cli.seed_demo import seed_demo_data
from app.models.event import Event


def test_swagger_docs_and_openapi_schema_available(client: TestClient) -> None:
    docs_res = client.get("/docs")
    assert docs_res.status_code == 200

    openapi_res = client.get("/openapi.json")
    assert openapi_res.status_code == 200
    paths = openapi_res.json()["paths"]
    expected_paths = [
        "/api/auth/register",
        "/api/auth/login",
        "/api/events",
        "/api/events/search",
        "/api/events/{event_id}",
        "/api/events/{event_id}/add-seats",
        "/api/events/{event_id}/book",
        "/api/bookings/me",
        "/api/bookings/{booking_id}/cancel",
    ]
    for path in expected_paths:
        assert path in paths


def test_cors_allows_local_react_frontend(client: TestClient) -> None:
    res = client.options(
        "/api/events",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_seed_demo_data_is_idempotent(db_session: Session) -> None:
    first_count = seed_demo_data(db_session)
    assert first_count >= 3

    second_count = seed_demo_data(db_session)
    assert second_count == 0

    events = list(db_session.scalars(select(Event)).all())
    assert len(events) == first_count
