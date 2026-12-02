\# Assessment 5 — Python Financial Calculations



\## 1. Objective



Implement precise financial calculations using Python's `Decimal` type and expose them through a FastAPI service.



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



Main files:



\- `app/calculations.py` — financial calculation functions.

\- `app/main.py` — FastAPI application and endpoints.

\- `tests/test\_calculations.py` — calculation unit tests.

\- `tests/test\_api.py` — API endpoint tests.



\## 4. Financial calculations



Implemented operations:



1\. Monetary addition.

2\. Monetary subtraction.

3\. Percentage-based fee calculation.

4\. Simple interest calculation.

5\. Monetary rounding to two decimal places using `ROUND\_HALF\_UP`.



Financial calculations use Python's `Decimal` type instead of binary floating-point arithmetic.



Float inputs are rejected by the calculation conversion function. Non-finite amounts and invalid fee or interest inputs are also rejected.



\## 5. API endpoints



| Method | Endpoint | Purpose |

|---|---|---|

| GET | `/health` | Service health |

| POST | `/calculations/add` | Add two amounts |

| POST | `/calculations/subtract` | Subtract amounts |

| POST | `/calculations/fee` | Calculate percentage fee |

| POST | `/calculations/interest` | Calculate simple interest |



Interactive API documentation is available at `/docs` while the service is running.



\## 6. Validation and error handling



Pydantic validates incoming request data.



\- Negative monetary amounts are rejected.

\- Fee percentages must be between 0 and 100.

\- Negative interest rates and durations are rejected.

\- Non-finite decimal values are rejected.

\- Invalid API request data returns HTTP 422.



\## 7. Test evidence



Command:



`python -m pytest tests -v`



Result:



\*\*18 tests passed, 0 failed.\*\*



\- 11 financial calculation tests.

\- 7 API endpoint tests.



The API health endpoint and addition endpoint were also tested manually.



Precision check:



`0.10 + 0.20 = 0.30`



\## 8. Limitations and future improvements



\- Add currency-specific precision and rounding rules.

\- Add compound interest and additional financial products.

\- Add currency and maximum-amount validation.

\- Integrate risk calculations with the financial analytics API.

\- Review the Starlette test-client deprecation warning and dependency compatibility.



\## 9. Assessment status



Core Python financial calculations and the FastAPI calculation service are implemented and tested. Further financial-domain validation and integration remain future improvements.

