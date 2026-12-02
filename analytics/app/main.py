
from decimal import Decimal

from fastapi import FastAPI
from pydantic import BaseModel, Field, ConfigDict

from app.calculations import (
    add_money,
    subtract_money,
    calculate_percentage_fee,
    calculate_simple_interest,
)

from app.risk import calculate_risk_score


app = FastAPI(
    title="FinCore Financial Analytics API",
    description="Precision-based financial calculations and transaction risk analytics",
    version="1.1.0",
)


# Request models

class MoneyRequest(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)

    first_amount: Decimal = Field(ge=0)
    second_amount: Decimal = Field(ge=0)


class FeeRequest(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)

    amount: Decimal = Field(ge=0)
    percentage: Decimal = Field(ge=0, le=100)


class InterestRequest(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)

    principal: Decimal = Field(ge=0)
    annual_rate: Decimal = Field(ge=0)
    years: Decimal = Field(ge=0)


class RiskRequest(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)

    transaction_amount: Decimal = Field(ge=0)
    daily_transaction_count: int = Field(ge=0)
    account_age_days: int = Field(ge=0)
    failed_transactions: int = Field(ge=0)


# Health endpoint

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "FinCore Financial Analytics API",
    }


# Financial calculation endpoints

@app.post("/calculations/add")
def addition(request: MoneyRequest):
    result = add_money(
        request.first_amount,
        request.second_amount,
    )

    return {
        "operation": "addition",
        "result": result,
    }


@app.post("/calculations/subtract")
def subtraction(request: MoneyRequest):
    result = subtract_money(
        request.first_amount,
        request.second_amount,
    )

    return {
        "operation": "subtraction",
        "result": result,
    }


@app.post("/calculations/fee")
def fee_calculation(request: FeeRequest):
    result = calculate_percentage_fee(
        request.amount,
        request.percentage,
    )

    return {
        "operation": "percentage_fee",
        "result": result,
    }


@app.post("/calculations/interest")
def interest_calculation(request: InterestRequest):
    result = calculate_simple_interest(
        request.principal,
        request.annual_rate,
        request.years,
    )

    return {
        "operation": "simple_interest",
        "result": result,
    }


# Transaction risk analytics endpoint

@app.post("/risk/score")
def risk_scoring(request: RiskRequest):
    result = calculate_risk_score(
        transaction_amount=request.transaction_amount,
        daily_transaction_count=request.daily_transaction_count,
        account_age_days=request.account_age_days,
        failed_transactions=request.failed_transactions,
    )

    return {
        "operation": "transaction_risk_assessment",
        **result,
    }
