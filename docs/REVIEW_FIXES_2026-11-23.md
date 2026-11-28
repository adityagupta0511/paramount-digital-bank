# Review changes — 23 November 2026

## Changes made in this review copy

1. Added `Currency.accountCreationVersion`, a transaction coordination field.
2. Currency create/update/status/default operations now use MongoDB transactions.
3. Concurrent first-currency creation is handled using the existing unique partial default-currency index; a losing first-currency request is retried as a non-default currency.
4. Account creation now conditionally updates the currency coordination field inside the same transaction that inserts the account and opening ledger entry. It rejects stale currency status, code, or decimal settings.
5. Approval-based account opening now revalidates the customer and currency using the approval transaction session.
6. Added a regression test covering currency decimal changes and deactivation between account preparation and account insertion.

## Verification performed on this review copy

- `node --check` passed for all five modified JavaScript files:
  - `server/models/Currency.js`
  - `server/services/currency.service.js`
  - `server/services/account.service.js`
  - `server/services/approval.executors.js`
  - `server/tests/phase5.test.js`

## Verification still required before production deployment

- The database-backed backend suite must be rerun against a disposable MongoDB replica-set database (`TEST_DB_URL` database name must contain `test`). This review environment did not have `mongod`/`mongosh` available.
- Frontend build and unit tests must be rerun on the target Node/npm environment. The ZIP's `node_modules` were Windows-specific and could not be executed in this Linux review environment; dependency installation timed out.
- Run `npm audit` after dependency installation and resolve all advisories before production.

## Security/dependency blocker found

Historical note: this review originally found Multer 1.4.5-lts.2. The subsequently supplied project ZIP now declares Multer 2.5.0 in both `server/package.json` and `server/package-lock.json`. Re-run upload/storage tests and `npm audit` in the target environment; do not treat the dependency set as security-cleared until that fresh audit passes.

## Deployment status

No GitHub push or live Render/Vercel deployment was performed from this review environment. Production MongoDB, Cloudinary, SMTP, Render and Vercel credentials are not available here.
