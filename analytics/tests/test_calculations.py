
import pytest
from decimal import Decimal

from app.calculations import (
    add_money,
    subtract_money,
    calculate_percentage_fee,
    calculate_simple_interest,
    round_money,
    to_decimal,
)


def test_add_money():
    assert add_money("100.10", "50.20") == Decimal("150.30")


def test_subtract_money():
    assert subtract_money("200.00", "75.50") == Decimal("124.50")


def test_decimal_avoids_float_precision_errors():
    result = add_money("0.10", "0.20")
    assert result == Decimal("0.30")


def test_round_money_half_up():
    assert round_money(Decimal("10.125")) == Decimal("10.13")


def test_calculate_percentage_fee():
    assert calculate_percentage_fee("1000.00", "2.5") == Decimal("25.00")


def test_calculate_simple_interest():
    result = calculate_simple_interest("10000", "5", "2")
    assert result == Decimal("1000.00")


def test_reject_float_input():
    with pytest.raises(TypeError):
        to_decimal(0.1)


def test_reject_negative_fee_amount():
    with pytest.raises(ValueError):
        calculate_percentage_fee("-100", "2")


def test_reject_percentage_above_100():
    with pytest.raises(ValueError):
        calculate_percentage_fee("100", "150")


def test_reject_negative_interest_rate():
    with pytest.raises(ValueError):
        calculate_simple_interest("1000", "-5", "2")


def test_reject_non_finite_amount():
    with pytest.raises(ValueError):
        to_decimal("NaN")
