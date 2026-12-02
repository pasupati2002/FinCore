\# Assessment 6 — FastAPI Risk Analytics



\## 1. Objective



Implement a rule-based transaction risk analytics service using FastAPI and Python.



The service evaluates synthetic transaction information and assigns a risk score between 0 and 100.



\## 2. Technology



\- Python 3.12.5

\- FastAPI

\- Pydantic

\- Decimal

\- Uvicorn

\- Pytest

\- HTTPX



\## 3. Implementation



Project location: `analytics/`



Files:



\- `app/risk.py` — transaction risk scoring rules.

\- `app/main.py` — FastAPI application and risk endpoint.

\- `tests/test\_api.py` — API and risk classification tests.



\## 4. Risk scoring factors



The demonstration scoring model evaluates:



1\. Transaction amount.

2\. Daily transaction count.

3\. Account age.

4\. Failed transaction count.



The score is capped at 100.



\## 5. Risk classifications



| Score | Risk level | Recommendation |

|---|---|---|

| 0–34 | LOW | ALLOW |

| 35–69 | MEDIUM | MONITOR |

| 70–100 | HIGH | REVIEW |



\## 6. API endpoint



| Method | Endpoint | Purpose |

|---|---|---|

| POST | `/risk/score` | Calculate transaction risk |



The request includes transaction amount, daily transaction count, account age in days, and failed transaction count.



\## 7. Validation



\- Transaction amounts cannot be negative.

\- Transaction counts cannot be negative.

\- Account age cannot be negative.

\- Failed transaction counts cannot be negative.

\- Non-finite decimal inputs are rejected.



Invalid request data returns HTTP 422.



\## 8. Test evidence



Command:



`python -m pytest tests -v`



Result:



\*\*22 tests passed, 0 failed.\*\*



Risk-specific test coverage includes:



\- High-risk transaction.

\- Medium-risk transaction.

\- Low-risk transaction.

\- Negative transaction amount rejection.



The live API was also tested with synthetic high-risk transaction data and returned:



\- Risk score: 100

\- Risk level: HIGH

\- Recommendation: REVIEW



\## 9. Limitations and future improvements



\- This is a demonstration rules engine, not a production fraud-detection model.

\- Scoring thresholds require domain validation before real-world use.

\- Add historical transaction analysis.

\- Add configurable risk rules.

\- Add audit logging and explainable risk factors.

\- Add model evaluation and monitoring if machine-learning risk scoring is introduced.



\## 10. Assessment status



Core risk analytics API implemented and tested successfully. The scoring model uses synthetic data and is intended for educational simulation only.

