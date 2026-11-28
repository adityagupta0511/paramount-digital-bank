# Paramount Digital Banking Demo — source audit

Audit date: 28 November 2026

## Scope

Reviewed the uploaded project archive (`paramount-digital-bank-main (1).zip`), including the React/Vite client, Express API, deployment configuration, package manifests/lockfiles, public pages, route definitions, and included documentation.

## Findings and changes made in this review copy

1. **Public credential pages were exposed.** `/login/admin`, `/login/employee`, `/login/customer`, `/forgot-password`, and `/reset-password` were public routes. The login form sent the entered identifier and password to the real `/api/auth/login` endpoint. These routes now redirect to the project overview in the public build; the public navigation and page links to portal login were removed. The full authentication source remains in the repository for local/private use.
2. **Public pages linked to sign-in from multiple places.** The header dropdown, mobile menu, footer, Services, Contact, and Open Account pages included portal-login links. These links were removed or replaced with project-overview navigation.
3. **Privacy wording contradicted the demo-only notice.** The old Privacy page said the application may collect customer details, account information, contact details, and transaction records, and told visitors to use an authorized login page and report account activity. It has been replaced with a public-demo notice that accurately describes the browser-only sample forms, hosting logs, and the disabled public API.
4. **Public API routes accepted submissions.** The backend exposed login, password recovery, contact-enquiry, and account-application endpoints. The public Render configuration now enables `PUBLIC_PORTFOLIO_MODE=true`; in this mode the API returns `503` for every API route except `/api/health`. The server also skips database connection/credential validation in this mode.
5. **Financial-service presentation needed clearer boundaries.** Services, loan UI, footer, and homepage copy were adjusted to identify the project as a software portfolio demonstration, not a live bank or lender. The fake social links were replaced by the repository link.
6. **Environment review.** The uploaded archive contains no `server/.env`, `client/.env.local`, or other private `.env` file. `client/.env.production` contains only `VITE_API_URL=/api` and the public portfolio-mode flag; it contains no secret. The server lockfile and manifest both resolve Multer 2.5.0.

## Verification performed in this audit environment

- Parsed all 64 client `.js`/`.jsx` files with the installed TypeScript parser: **0 syntax errors**.
- Ran `node --check` over all server `.js` files: **passed**.
- Static scan of public pages: no password/email/telephone input fields, no API POST/PUT/PATCH calls or `fetch()` calls, and no public links to login or password-reset routes.
- Checked `client/vercel.json`, `client/.env.production`, `render.yaml`, and the package manifests/lockfiles for configuration consistency.

## Not verified / limitations

- `npm ci` could not finish in this environment (dependency installation attempts timed out). The installed Node 22.16.0 also produced engine warnings: `jsdom@31.0.1` requires Node 22.22.2+ (or 24.15.0+), and `undici@8.13.1` requires Node 22.19.0+. Upgrade the local Node runtime before running the full test suite. Therefore a fresh Vite production build, Vitest suite, database-backed backend suite, browser E2E suite, and fresh `npm audit` were **not run** on this exact modified copy. The historical `docs/TEST_REPORT.md` results describe an earlier tested build and are not a certification of this review copy.
- Live Render and Vercel environment settings cannot be changed from this source audit. Confirm `PUBLIC_PORTFOLIO_MODE=true` in the existing Render service and deploy the updated Vercel client.
- Search Console showed `Sample URLs: N/A`; therefore the precise page Google flagged cannot be identified from the report. The login/credential and privacy inconsistencies were high-priority risks found in the source, but they are not proven to be Google's exact detection trigger.
- A code change does not automatically remove a Safe Browsing warning. After deployment, inspect the live pages and request a Security Issues review only after confirming the public site is in portfolio mode. Google says a review can take from a few days to a few weeks.
