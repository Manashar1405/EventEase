from typing import Annotated

from pydantic import AfterValidator, EmailStr, TypeAdapter

_EMAIL_ADAPTER = TypeAdapter(EmailStr)


def normalize_email(email: str) -> str:
    """Normalize an email address to stripped lowercase."""
    return str(email).strip().lower()


def validate_and_normalize_email(email: str) -> str:
    """Validate an email string using Pydantic EmailStr and normalize it."""
    validated = _EMAIL_ADAPTER.validate_python(email)
    return normalize_email(str(validated))


NormalizedEmail = Annotated[EmailStr, AfterValidator(normalize_email)]
