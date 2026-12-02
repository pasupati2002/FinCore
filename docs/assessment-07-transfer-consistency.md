# Assessment 7 — Transfer Consistency Engine

## Objective
Implement a reliable wallet-to-wallet transfer engine that protects balances and ledger records against duplicate requests, insufficient funds, and concurrent operations.

## Implementation
File: `backend/src/services/transfer.ts`

The engine uses:
- PostgreSQL transactions through Prisma.
- Row-level wallet locks using `SELECT ... FOR UPDATE`.
- Consistent wallet lock ordering.
- Decimal arithmetic for monetary amounts.
- Idempotency keys and request-detail comparison.
- Atomic source and destination balance updates.
- Double-entry ledger journal creation.
- Audit log records.
- Error handling for insufficient funds, invalid requests, unauthorized wallet access, and conflicting idempotency keys.

API endpoint: `POST /api/transfers`

The endpoint requires authentication and an `Idempotency-Key` request header.

## Automated test evidence

Test file: `backend/tests/transfers.test.ts`

Command: `npx jest tests/transfers.test.ts --runInBand`

Result: 1 test suite passed; all 5 tests passed.

Test cases:
1. Successful transfer updates both wallet balances and creates two balanced ledger entries.
2. Duplicate requests return the existing transfer without processing it again.
3. Reusing an idempotency key with different details is rejected.
4. Insufficient funds are rejected without changing balances.
5. Concurrent transfers cannot both spend funds that are insufficient for both requests.

## Manual integration evidence

- A ₹100 transfer changed the source balance from ₹1,000 to ₹900 and destination balance from ₹100 to ₹200.
- The journal contained a ₹100 debit and a ₹100 credit.
- Repeating the same request did not change balances again.
- An insufficient-funds request was rejected without changing balances.
- Two concurrent ₹600 requests against a ₹900 source balance resulted in one success and one rejection.
- Reusing an idempotency key with a different amount returned HTTP 409.

## Security and data integrity

- Only the authenticated owner can initiate a transfer from their source wallet.
- Both wallets must exist and be active.
- Both wallets must use the same currency.
- Transfer amounts must be positive and have no more than two decimal places.
- Wallet updates, transfer creation, ledger entries, and audit logging run within one database transaction.

## Scope and limitations

This assessment demonstrates the core transfer consistency engine.

Not yet implemented:
- Transfer reversal workflows.
- Cross-currency settlement.
- External payment-provider settlement.
- Full reconciliation of opening balances and ledger balances.
- Production-grade operational monitoring and recovery.

All test data is synthetic. No real money or payment credentials are used.

## Conclusion

The five automated transfer consistency tests passed. Manual integration checks also demonstrated idempotency, balanced ledger entries, insufficient-funds protection, and safe concurrent spending.
