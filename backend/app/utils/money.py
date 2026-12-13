from decimal import Decimal, InvalidOperation
import math
from typing import Any


def parse_money_amount(value: Any, *, allow_zero: bool = False) -> Decimal:
    """Parse a numeric/string monetary value into a Decimal with at most 2 decimals."""
    if isinstance(value, bool):
        raise ValueError("Monetary amount must be a number, not a boolean")

    try:
        if isinstance(value, float):
            if not math.isfinite(value):
                raise ValueError("Monetary amount must be finite")
            dec = Decimal(str(value))
        elif isinstance(value, (int, Decimal)):
            dec = Decimal(value)
        elif isinstance(value, str):
            dec = Decimal(value.strip())
        else:
            raise ValueError("Invalid monetary amount")
    except (InvalidOperation, ValueError) as exc:
        raise ValueError("Invalid monetary amount") from exc

    if not dec.is_finite():
        raise ValueError("Monetary amount must be finite")

    exponent = dec.as_tuple().exponent
    if isinstance(exponent, int) and exponent < -2:
        raise ValueError("Monetary amount cannot have more than 2 decimal places")

    if allow_zero:
        if dec < Decimal("0"):
            raise ValueError("Monetary amount cannot be negative")
    else:
        if dec <= Decimal("0"):
            raise ValueError("Monetary amount must be greater than zero")

    return dec.quantize(Decimal("0.01"))


def decimal_to_cents(amount: Decimal) -> int:
    """Convert a 2-decimal-place Decimal amount to integer cents."""
    return int((amount.quantize(Decimal("0.01")) * 100).to_integral_exact())


def cents_to_decimal(cents: int) -> Decimal:
    """Convert integer cents to a 2-decimal-place Decimal amount."""
    return (Decimal(cents) / Decimal(100)).quantize(Decimal("0.01"))
