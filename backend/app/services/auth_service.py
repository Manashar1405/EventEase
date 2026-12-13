from fastapi import HTTPException, status
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.user import User, UserRole
from app.schemas.auth import TokenResponse, UserRegisterRequest, UserResponse
from app.utils.security import create_access_token, hash_password, verify_password
from app.utils.validators import normalize_email, validate_and_normalize_email


def register_user(db: Session, payload: UserRegisterRequest) -> User:
    """Register a standard user account; public registration can never grant admin."""
    normalized_email = normalize_email(str(payload.email))
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    user = User(
        name=payload.name,
        email=normalized_email,
        hashed_password=hash_password(payload.password),
        role=UserRole.USER,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        ) from exc
    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> User:
    """Validate email and password and return the matching user."""
    normalized_email = normalize_email(email)
    user = db.scalar(select(User).where(User.email == normalized_email))
    if user is None or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def build_token_response(user: User) -> TokenResponse:
    """Issue a JWT access token response for an authenticated user."""
    token = create_access_token(
        subject=str(user.id),
        email=user.email,
        role=user.role.value,
    )
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
    )


def create_admin_user(db: Session, name: str, email: str, password: str) -> User:
    """Create a local administrator account (for trusted local CLI setup only)."""
    stripped_name = name.strip()
    if not stripped_name:
        raise ValueError("Admin name must not be empty")
    if len(password) < 8:
        raise ValueError("Admin password must be at least 8 characters long")

    try:
        normalized_email = validate_and_normalize_email(email)
    except ValidationError as exc:
        raise ValueError("Invalid admin email address") from exc
    existing = db.scalar(select(User).where(User.email == normalized_email))
    if existing is not None:
        raise ValueError(f"User with email '{normalized_email}' already exists")

    admin = User(
        name=stripped_name,
        email=normalized_email,
        hashed_password=hash_password(password),
        role=UserRole.ADMIN,
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin
