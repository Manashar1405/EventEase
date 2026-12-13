from typing import Annotated, Any

from pydantic import AfterValidator, BeforeValidator, EmailStr, Field, TypeAdapter

_EMAIL_ADAPTER = TypeAdapter(EmailStr)


def normalize_email(email: str) -> str:
    """Normalize an email address to stripped lowercase."""
    return str(email).strip().lower()


def validate_and_normalize_email(email: str) -> str:
    """Validate an email string using Pydantic EmailStr and normalize it."""
    validated = _EMAIL_ADAPTER.validate_python(email)
    return normalize_email(str(validated))


def strip_non_empty(value: str) -> str:
    """Strip surrounding whitespace and reject empty strings."""
    stripped = value.strip()
    if not stripped:
        raise ValueError("Value must not be empty")
    return stripped


def require_strict_int(value: Any) -> int:
    """Reject booleans, floats, and strings; require an exact Python int."""
    if type(value) is not int:
        raise ValueError("Value must be an integer")
    return value


NormalizedEmail = Annotated[EmailStr, AfterValidator(normalize_email)]
NonEmptyStr = Annotated[str, AfterValidator(strip_non_empty)]
StrictNonNegativeInt = Annotated[int, BeforeValidator(require_strict_int), Field(ge=0)]
StrictPositiveInt = Annotated[int, BeforeValidator(require_strict_int), Field(ge=1)]
