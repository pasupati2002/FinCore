
# Assessment 4 — Financial Identity and Authorization

## Objective

Implement secure customer registration, login, JWT authentication, protected profile access, and role-based authorization.

## Technology

- Node.js and Express
- TypeScript
- PostgreSQL
- Prisma ORM
- bcryptjs for password hashing
- JSON Web Tokens (JWT)
- Zod for input validation
- Jest and Supertest for automated testing

## Implemented Features

1. Customer registration with email validation.
2. Password hashing using bcrypt with 12 salt rounds.
3. Duplicate email registration prevention.
4. Customer login with password verification.
5. JWT generation with a one-hour expiration.
6. JWT authentication middleware.
7. Protected customer profile endpoint.
8. Role-based authorization for ADMIN endpoints.
9. Rejection of invalid and expired tokens.
10. Automated API tests.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | API health check |
| POST | /api/customers/register | Register customer |
| POST | /api/auth/login | Customer login |
| GET | /api/auth/me | Retrieve authenticated user |
| GET | /api/auth/admin | ADMIN-only access |
| GET | /api/profile/me | Retrieve own customer profile |

## Security Controls

- Passwords are never returned in API responses.
- Passwords are stored as bcrypt hashes.
- Email addresses are normalized to lowercase.
- Zod validates registration and login input.
- JWT tokens are required for protected endpoints.
- Invalid tokens are rejected.
- CUSTOMER users cannot access ADMIN-only endpoints.
- Customer profile access uses the authenticated user's ID.

## Automated Test Results

Command:

```powershell
npm test
```

Result:

- Test Suites: 1 passed
- Tests: 10 passed
- Snapshots: 0
- TypeScript compilation: Passed

## TypeScript Verification

Command:

```powershell
npx tsc --noEmit
```

Result: Passed with no compilation errors.

## Limitations and Remaining Work

- Add resource-level authorization tests.
- Add automated tests for ADMIN access and expired tokens.
- Review JWT secret management and token revocation strategy.
- Add broader security testing and documentation.

## Safety

FinCore uses synthetic customer information and local development credentials only. No real financial transactions or customer banking data are processed.
