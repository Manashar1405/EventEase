from collections.abc import Generator
from pathlib import Path
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.database import Base, configure_sqlite_engine, get_db
from app.main import app
from app.models.user import User
from app.schemas.auth import UserRegisterRequest
from app.services.auth_service import build_token_response, create_admin_user, register_user


@pytest.fixture()
def test_db_path() -> Generator[Path, None, None]:
    with tempfile.TemporaryDirectory() as tmpdir:
        yield Path(tmpdir) / "test_eventease.db"


@pytest.fixture()
def test_engine(test_db_path: Path):
    engine = create_engine(
        f"sqlite:///{test_db_path}",
        connect_args={"check_same_thread": False, "timeout": 15},
    )
    configure_sqlite_engine(engine)

    Base.metadata.create_all(bind=engine)
    try:
        yield engine
    finally:
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def db_session_factory(test_engine):
    return sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture()
def db_session(db_session_factory) -> Generator[Session, None, None]:
    session = db_session_factory()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(db_session_factory, monkeypatch: pytest.MonkeyPatch) -> Generator[TestClient, None, None]:
    monkeypatch.setattr("app.main.init_db", lambda: None)

    def _override_get_db() -> Generator[Session, None, None]:
        session = db_session_factory()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def regular_user(db_session: Session) -> User:
    return register_user(
        db_session,
        UserRegisterRequest(
            name="Regular User",
            email="user@example.com",
            password="UserPassword123!",
        ),
    )


@pytest.fixture()
def admin_user(db_session: Session) -> User:
    return create_admin_user(
        db_session,
        name="Admin User",
        email="admin@example.com",
        password="AdminPassword123!",
    )


@pytest.fixture()
def user_headers(regular_user: User) -> dict[str, str]:
    token = build_token_response(regular_user).access_token
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def admin_headers(admin_user: User) -> dict[str, str]:
    token = build_token_response(admin_user).access_token
    return {"Authorization": f"Bearer {token}"}
