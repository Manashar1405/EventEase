from datetime import datetime, timedelta, timezone

import jwt
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.user import User, UserRole
from app.services.auth_service import create_admin_user


def test_health_check(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_register_user_success(client: TestClient, db_session: Session) -> None:
    payload = {
        "name": "Alice Johnson",
        "email": "Alice@Example.com",
        "password": "StrongPassword123!",
    }
    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Alice Johnson"
    assert data["email"] == "alice@example.com"
    assert data["role"] == "user"
    assert "id" in data
    assert "password" not in data
    assert "hashed_password" not in data

    user = db_session.scalar(select(User).where(User.email == "alice@example.com"))
    assert user is not None
    assert user.hashed_password != "StrongPassword123!"


def test_register_prevents_admin_privilege_escalation(client: TestClient) -> None:
    payload = {
        "name": "Sneaky User",
        "email": "sneaky@example.com",
        "password": "StrongPassword123!",
        "role": "admin",
    }
    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 201
    assert response.json()["role"] == "user"


def test_register_rejects_duplicate_email_case_insensitive(client: TestClient) -> None:
    payload = {
        "name": "Bob",
        "email": "bob@example.com",
        "password": "StrongPassword123!",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    duplicate = client.post(
        "/api/auth/register",
        json={
            "name": "Bob Clone",
            "email": "BOB@EXAMPLE.COM",
            "password": "AnotherPassword123!",
        },
    )
    assert duplicate.status_code == 409


def test_register_rejects_invalid_email_and_short_password(client: TestClient) -> None:
    bad_email = client.post(
        "/api/auth/register",
        json={"name": "Bad", "email": "not-an-email", "password": "StrongPassword123!"},
    )
    assert bad_email.status_code == 422

    short_pw = client.post(
        "/api/auth/register",
        json={"name": "Short", "email": "short@example.com", "password": "123"},
    )
    assert short_pw.status_code == 422


def test_login_success_returns_jwt_and_user(client: TestClient) -> None:
    client.post(
        "/api/auth/register",
        json={
            "name": "Carol",
            "email": "carol@example.com",
            "password": "StrongPassword123!",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={"email": "CAROL@example.com", "password": "StrongPassword123!"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["token_type"] == "bearer"
    assert isinstance(data["access_token"], str) and len(data["access_token"]) > 20
    assert data["user"]["email"] == "carol@example.com"
    assert data["user"]["role"] == "user"


def test_login_rejects_invalid_credentials(client: TestClient) -> None:
    client.post(
        "/api/auth/register",
        json={
            "name": "Dave",
            "email": "dave@example.com",
            "password": "StrongPassword123!",
        },
    )

    wrong_pw = client.post(
        "/api/auth/login",
        json={"email": "dave@example.com", "password": "WrongPassword!"},
    )
    assert wrong_pw.status_code == 401

    missing_user = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "StrongPassword123!"},
    )
    assert missing_user.status_code == 401


def test_auth_me_requires_valid_token(client: TestClient) -> None:
    # Missing token
    assert client.get("/api/auth/me").status_code == 401

    # Malformed token
    assert (
        client.get(
            "/api/auth/me",
            headers={"Authorization": "Bearer not.a.valid.token"},
        ).status_code
        == 401
    )

    # Expired token
    settings = get_settings()
    expired_token = jwt.encode(
        {
            "sub": "1",
            "email": "expired@example.com",
            "role": "user",
            "exp": datetime.now(timezone.utc) - timedelta(minutes=5),
        },
        settings.SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )
    assert (
        client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {expired_token}"},
        ).status_code
        == 401
    )

    # Valid token
    client.post(
        "/api/auth/register",
        json={
            "name": "Eve",
            "email": "eve@example.com",
            "password": "StrongPassword123!",
        },
    )
    login_res = client.post(
        "/api/auth/login",
        json={"email": "eve@example.com", "password": "StrongPassword123!"},
    )
    token = login_res.json()["access_token"]
    me_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "eve@example.com"


def test_create_local_admin_account_and_login(
    client: TestClient, db_session: Session
) -> None:
    admin = create_admin_user(
        db_session,
        name="Local Admin",
        email="Admin@EventEase.local",
        password="AdminSecretPassword123!",
    )
    assert admin.role == UserRole.ADMIN
    assert admin.email == "admin@eventease.local"

    login_res = client.post(
        "/api/auth/login",
        json={"email": "admin@eventease.local", "password": "AdminSecretPassword123!"},
    )
    assert login_res.status_code == 200
    assert login_res.json()["user"]["role"] == "admin"
