
from decimal import Decimal, ROUND_HALF_UP, InvalidOperation


CENT = Decimal("0.01")


def to_decimal(value: str | int | Decimal) -> Decimal:
    """Convert an input to Decimal without introducing float errors."""
    if isinstance(value, float):
        raise TypeError("Float values are not accepted for financial calculations.")

    try:
        amount = Decimal(str(value))
    except (InvalidOperation, ValueError):
        raise ValueError("Invalid monetary amount.")

    if not amount.is_finite():
        raise ValueError("Amount must be a finite number.")

    return amount


def round_money(amount: Decimal) -> Decimal:
    """Round a monetary amount to two decimal places."""
    return amount.quantize(CENT, rounding=ROUND_HALF_UP)


def add_money(first: str | int | Decimal,
              second: str | int | Decimal) -> Decimal:
    """Add two monetary amounts."""
    return round_money(to_decimal(first) + to_decimal(second))


def subtract_money(first: str | int | Decimal,
                   second: str | int | Decimal) -> Decimal:
    """Subtract one monetary amount from another."""
    return round_money(to_decimal(first) - to_decimal(second))


def calculate_percentage_fee(
    amount: str | int | Decimal,
    percentage: str | int | Decimal,
) -> Decimal:
    """Calculate a percentage-based fee."""
    principal = to_decimal(amount)
    rate = to_decimal(percentage)

    if principal < 0:
        raise ValueError("Amount cannot be negative.")

    if rate < 0 or rate > 100:
        raise ValueError("Percentage must be between 0 and 100.")

    fee = principal * rate / Decimal("100")
    return round_money(fee)


def calculate_simple_interest(
    principal: str | int | Decimal,
    annual_rate: str | int | Decimal,
    years: str | int | Decimal,
) -> Decimal:
    """Calculate simple interest using an annual percentage rate."""
    amount = to_decimal(principal)
    rate = to_decimal(annual_rate)
    duration = to_decimal(years)

    if amount < 0:
        raise ValueError("Principal cannot be negative.")

    if rate < 0:
        raise ValueError("Interest rate cannot be negative.")

    if duration < 0:
        raise ValueError("Duration cannot be negative.")

    interest = amount * rate * duration / Decimal("100")
    return round_money(interest)
