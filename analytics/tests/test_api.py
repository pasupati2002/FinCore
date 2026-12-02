
from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


# Existing financial API tests

def test_health_endpoint():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_addition_endpoint():
    response = client.post(
        "/calculations/add",
        json={
            "first_amount": "0.10",
            "second_amount": "0.20",
        },
    )

    assert response.status_code == 200
    assert response.json()["result"] == 0.3


def test_subtraction_endpoint():
    response = client.post(
        "/calculations/subtract",
        json={
            "first_amount": "200.00",
            "second_amount": "75.50",
        },
    )

    assert response.status_code == 200
    assert response.json()["result"] == 124.5


def test_fee_endpoint():
    response = client.post(
        "/calculations/fee",
        json={
            "amount": "1000.00",
            "percentage": "2.5",
        },
    )

    assert response.status_code == 200
    assert response.json()["result"] == 25.0


def test_interest_endpoint():
    response = client.post(
        "/calculations/interest",
        json={
            "principal": "10000",
            "annual_rate": "5",
            "years": "2",
        },
    )

    assert response.status_code == 200
    assert response.json()["result"] == 1000.0


def test_rejects_negative_amount():
    response = client.post(
        "/calculations/add",
        json={
            "first_amount": "-100",
            "second_amount": "50",
        },
    )

    assert response.status_code == 422


def test_rejects_percentage_above_100():
    response = client.post(
        "/calculations/fee",
        json={
            "amount": "1000",
            "percentage": "150",
        },
    )

    assert response.status_code == 422


# Risk analytics tests

def test_high_risk_transaction():
    response = client.post(
        "/risk/score",
        json={
            "transaction_amount": "120000",
            "daily_transaction_count": 25,
            "account_age_days": 2,
            "failed_transactions": 6,
        },
    )

    assert response.status_code == 200
    assert response.json()["risk_score"] == 100
    assert response.json()["risk_level"] == "HIGH"
    assert response.json()["recommendation"] == "REVIEW"


def test_low_risk_transaction():
    response = client.post(
        "/risk/score",
        json={
            "transaction_amount": "500",
            "daily_transaction_count": 1,
            "account_age_days": 365,
            "failed_transactions": 0,
        },
    )

    assert response.status_code == 200
    assert response.json()["risk_score"] == 0
    assert response.json()["risk_level"] == "LOW"
    assert response.json()["recommendation"] == "ALLOW"


def test_medium_risk_transaction():
    response = client.post(
        "/risk/score",
        json={
            "transaction_amount": "50000",
            "daily_transaction_count": 6,
            "account_age_days": 20,
            "failed_transactions": 0,
        },
    )

    assert response.status_code == 200
    assert response.json()["risk_score"] == 35
    assert response.json()["risk_level"] == "MEDIUM"
    assert response.json()["recommendation"] == "MONITOR"


def test_rejects_negative_risk_amount():
    response = client.post(
        "/risk/score",
        json={
            "transaction_amount": "-100",
            "daily_transaction_count": 2,
            "account_age_days": 100,
            "failed_transactions": 0,
        },
    )

    assert response.status_code == 422
