# Assessment 8 — Payment and Notification Integrations

## Objective
Implement a simulated payment integration with signed webhook verification, duplicate-event protection, payment outcome processing, and a database-backed notification outbox.

## Implementation
- Sandbox payment provider identifier: SANDBOX.
- HMAC-SHA256 webhook signature verification using a server-side secret.
- Constant-time signature comparison.
- Raw request-body verification before JSON parsing.
- Rejection of invalid signatures and malformed payloads.
- Unique provider/event ID constraint for webhook deduplication.
- Transactional persistence of webhook events and notification records.
- Support for `payment.succeeded` and `payment.failed` event types.
- Notification outbox using the IN_APP channel.
- Duplicate deliveries do not create additional notification records.

## Verification Evidence

| Scenario | Expected result | Observed result |
|---|---|---|
| Valid signed event | HTTP 202 | Passed |
| Duplicate successful event | HTTP 200, duplicate true | Passed |
| Invalid signature | HTTP 401 | Passed |
| Successful payment event | SUCCEEDED, PROCESSED | Passed |
| Failed payment event | FAILED, PROCESSED | Passed |
| Duplicate failed event | HTTP 200, duplicate true | Passed |
| Notification persistence | One notification per event/channel | Passed |
| Backend regression tests | All tests pass | 21/21 passed |

## Security and Safety
- Uses synthetic payment data only.
- Does not connect to a real payment provider.
- Does not move real money.
- Webhook secrets are stored in backend environment configuration.
- Notifications are queued as PENDING; actual delivery and retry processing remain future work.

## Limitations
- No real payment settlement.
- No external email, SMS, or push notification delivery.
- No notification worker or retry scheduler.
- No provider-specific production integration.

## Assessment Status
Core sandbox webhook processing, signature verification, idempotency, payment outcome simulation, and notification outbox persistence are implemented and tested. Production delivery and provider integration remain incomplete.
