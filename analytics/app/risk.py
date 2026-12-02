from decimal import Decimal
from app.calculations import to_decimal


def calculate_risk_score(
    transaction_amount: str | int | Decimal,
    daily_transaction_count: int,
    account_age_days: int,
    failed_transactions: int,
) -> dict:
    """
    Calculate a demonstration transaction risk score from 0 to 100.

    Higher scores indicate higher risk.
    This is a simulated educational scoring model, not a
    production fraud-detection system.
    """

    amount = to_decimal(transaction_amount)

    if amount < 0:
        raise ValueError("Transaction amount cannot be negative.")

    if daily_transaction_count < 0:
        raise ValueError("Transaction count cannot be negative.")

    if account_age_days < 0:
        raise ValueError("Account age cannot be negative.")

    if failed_transactions < 0:
        raise ValueError("Failed transaction count cannot be negative.")

    score = 0

    # Large transaction amount
    if amount >= Decimal("100000"):
        score += 35
    elif amount >= Decimal("50000"):
        score += 20
    elif amount >= Decimal("10000"):
        score += 10

    # Unusually frequent transactions
    if daily_transaction_count >= 20:
        score += 25
    elif daily_transaction_count >= 10:
        score += 15
    elif daily_transaction_count >= 5:
        score += 5

    # Newly created accounts
    if account_age_days < 7:
        score += 20
    elif account_age_days < 30:
        score += 10

    # Failed transactions
    if failed_transactions >= 5:
        score += 20
    elif failed_transactions >= 3:
        score += 10
    elif failed_transactions >= 1:
        score += 5

    score = min(score, 100)

    if score >= 70:
        risk_level = "HIGH"
        recommendation = "REVIEW"
    elif score >= 35:
        risk_level = "MEDIUM"
        recommendation = "MONITOR"
    else:
        risk_level = "LOW"
        recommendation = "ALLOW"

    return {
        "risk_score": score,
        "risk_level": risk_level,
        "recommendation": recommendation,
    }