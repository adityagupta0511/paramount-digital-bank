# Paramount Bank – Net Banking
## Public portfolio deployment safety

The hosted Vercel/Render deployment is configured as a **public portfolio showcase**, not an online banking service. `VITE_PUBLIC_PORTFOLIO_MODE=true` removes public sign-in and password-recovery routes from the frontend. `PUBLIC_PORTFOLIO_MODE=true` on Render exposes only `/api/health`; all other API routes return `503`. Sample Contact and Account pages run locally in the browser and do not send form data.

The complete admin, employee, customer, authentication, and banking modules remain in this repository for local development and private staging. To run the full application locally, set `VITE_PUBLIC_PORTFOLIO_MODE=false` in the client environment and `PUBLIC_PORTFOLIO_MODE=false` in the server environment, use a disposable MongoDB database, and use fictional test data only. Never use real customer or financial data.


> **Educational portfolio project only.** Paramount Digital Bank is a fictional banking-workflow simulation, not a real bank, lender, payment provider, or licensed financial institution. It is not affiliated with any real financial institution. All users, accounts, balances, deposits, withdrawals, transfers, statements, and transactions are demo data. Never enter real credentials, OTPs, PINs, card details, identity documents, or personal/financial information. Do not use this project for real financial activity.

Node.js + Express + MongoDB (Mongoose) API in `server/`, and a React + Vite + Tailwind web app in `client/` (public website, and separate admin, employee and customer portals). One continuous project: every phase is built on top of the last.

| Phase | What is inside |
|---|---|
| 1-4 | Models, login (HTTP-only cookie JWT, CSRF), password reset, roles and permissions |
| 5 | Admin / employee / customer / branch / currency / account APIs, deposits, withdrawals, settings, branding |
| 6 | Transfers, beneficiaries, reversals + adjustments, maker-checker, dashboard + reports (CSV/PDF), receipts + statements (PDF), secure uploads, email |
| 7 | React web app: public site, logins, admin / employee / customer portals, contact enquiries |
| 8 | Audit and completion: password-reset page, forced first-login password change, cash desk (deposits / withdrawals), approvals screen, receipts + statements, document uploads, enquiries, branding, Cloudinary storage, per-IP login lock-out, browser + unit tests |

Full endpoint list: **docs/API.md** (105 endpoints).

## Requirements
Node.js 20 or newer (tested on 22), npm, and MongoDB 6 or newer **running as a replica set** (MongoDB Atlas free M0 already is one). Transactions need a replica set.

## Setup (first time)
1. **MongoDB**: create an Atlas cluster (Database Access user + Network Access rule), or run a local replica set (see "Tests" below).
2. Install the API:

        cd server
        npm install
        cp .env.example .env

3. Edit `server/.env`:
   - `DB_URL`, `JWT_SECRET` (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`), `CLIENT_URL` (no trailing slash).
   - Email (needed for password-reset emails): `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`. Without SMTP the reset link is only printed in the server console (development only).
   - Files: `STORAGE_DRIVER=local` for development. See "Document storage" for production.
   - First admin: set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, run `npm run seed:admin`, then delete `ADMIN_PASSWORD` from `.env`.
4. **Run `seed:admin` a SECOND time with a different `ADMIN_EMAIL`.** Reversals, adjustments and approvals need a *second* admin (nobody can approve their own request).
5. Start the API: `npm run dev` (development) or `npm start`, then open http://localhost:8080/api/health.

## Run the web app locally

    cd client
    npm install
    cp .env.example .env      # VITE_API_URL=http://localhost:8080/api
    npm run dev               # http://localhost:5173  (start the API first)

For local full-app development only (with `VITE_PUBLIC_PORTFOLIO_MODE=false`): http://localhost:5173/login/admin, `/login/employee`, `/login/customer`. The public hosted build intentionally redirects these paths to the project overview.
Customers and employees created by an admin get a temporary password and are made to choose their own at first login.

## Document storage (customer documents, profile images, bank logo)
Metadata (owner, type, size, checksum) is stored in MongoDB. The file itself is stored by a driver chosen with `STORAGE_DRIVER`:

| Value | Where files go | Use for |
|---|---|---|
| `local` (default) | `UPLOAD_DIR` (default `server/uploads`), never served as static files | development, tests |
| `cloudinary` | Cloudinary, type `authenticated` (no public URL). The API downloads each file with a signed URL only after its own permission check | **production** (Render wipes its disk on every deploy) |

Production variables (names only; get the values from your Cloudinary dashboard):
`STORAGE_DRIVER=cloudinary`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, optional `CLOUDINARY_FOLDER` (default `paramount-bank`).
The API refuses to start if the driver is `cloudinary` and a credential is missing. Files saved earlier on local disk stay readable after switching.
File rules (all drivers): PDF / PNG / JPEG only, type detected from file content, 5 MB for documents, 2 MB for images, owner or permitted staff only.
**Status:** the Cloudinary driver is covered by automated tests that use a fake Cloudinary. It has **not** been run against a real Cloudinary account.

## Tests

### 1. Backend tests (need a MongoDB replica set)
Use a throw-away database whose name contains `test`. Tests wipe their own databases (`<name>`, `<name>_p6`, `<name>_st`, `<name>_sec`, `<name>_atom`) and refuse to run on any other name, so production data cannot be touched.

    # one-time: a local replica set
    mongod --replSet rs0 --dbpath ./data --bind_ip 127.0.0.1 &
    node -e "const {MongoClient}=require('mongodb');(async()=>{const c=await MongoClient.connect('mongodb://127.0.0.1:27017/?directConnection=true');await c.db('admin').command({replSetInitiate:{_id:'rs0',members:[{_id:0,host:'127.0.0.1:27017'}]}});await c.close()})()"

    cd server
    TEST_DB_URL="mongodb://127.0.0.1:27017/paramount_test?replicaSet=rs0" npm test

(With Atlas use `mongodb+srv://USER:PASS@CLUSTER/paramount_test?retryWrites=true&w=majority`.) Without `TEST_DB_URL` the database tests are skipped, never run on real data.
What is covered: login/roles, every route requires login (route walk), employee/customer blocked from admin routes, JWT forgery, CSRF, NoSQL injection, CORS, rate limiting, lock-out, password reset, deposits / withdrawals / transfers / approvals / reversals, **rollback tests that inject a failure in the middle of a money operation**, duplicate-request protection, parallel requests, uploads and storage drivers.

### 2. Frontend unit tests

    cd client
    npm test

### 3. Browser end-to-end tests (real Firefox, real API, real database)
See `e2e/README.md`. They drive the real screens as admin, employee and customer and check the database through the API.

## Deploy

### 1. Push to GitHub

    git init
    git add .
    git status                # check: NO .env file and NO node_modules in the list
    git commit -m "Paramount Bank"
    git branch -M main
    git remote add origin https://github.com/<you>/<repo>.git
    git push -u origin main

`.gitignore` keeps `.env`, `node_modules`, `dist` and `server/uploads/*` out of Git. Never commit real secrets.

### 2. Backend on Render + frontend on Vercel (recommended setup)
Full steps are in **DEPLOYMENT.md**. In short:
- Render: create a Blueprint from `render.yaml`, then fill in `DB_URL`, `CLIENT_URL`, the three `CLOUDINARY_*` values and the `SMTP_*` values.
- Vercel: Root Directory `client`. `client/.env.production` already sets `VITE_API_URL=/api` and `client/vercel.json` forwards `/api/*` to the Render service, so the browser only talks to your Vercel domain and login cookies are first-party (they work in Safari and Chrome with strict cookie settings).
- If Render gives your service a URL other than `https://paramount-bank-api.onrender.com`, change the one `destination` line in `client/vercel.json`.
- Single-page-app routing is already set up (`client/vercel.json`, `client/public/_redirects`).

### 3. Other hosts / same-site domains
If both apps share a domain (`app.example.com` + `api.example.com`) you do not need the proxy: set `VITE_API_URL=https://api.example.com/api`, keep `COOKIE_SAMESITE=lax` and `TRUST_PROXY_HOPS=1`.
Without the proxy and on different sites, `COOKIE_SAMESITE=none` works in some browsers only (Safari and Brave block it).

## Security notes
- Login lock-out is counted **per account and per IP address**: a stranger who guesses wrong passwords gets his own IP blocked but cannot lock the real customer out. Attacks spread over many IPs still lock the account at 4 times the limit. Limits are admin settings (`maxLoginAttempts`, `lockMinutes`).
- Password-reset answers are identical for known and unknown emails and the email is sent in the background, so response time does not reveal which emails have accounts.
- Auth tokens are HS256 only, HTTP-only cookies, CSRF token on every state-changing request, rate limits on login / reset / contact / money actions.
- `TRUST_PROXY_HOPS` must match the number of proxies in front of the API (Render only = 1, Vercel -> Render = 2). Wrong values make all visitors share one rate-limit counter.

## Financial safety (how money is protected)
- All amounts are **integers in minor units**. Text amounts are parsed with string math (no floats).
- **One function changes balances** (`services/ledger.service.js`). It uses an atomic conditional update, so a balance can never go below zero, even with parallel requests.
- Every money movement (deposit, withdrawal, transfer, reversal, adjustment, approval) runs in **one MongoDB transaction** with its ledger rows.
- **Idempotency-Key** is required on deposits, withdrawals and transfers. A unique database index stops a duplicate even when requests arrive at the same moment.
- The **ledger is append-only**: transactions, transfers, approval requests and audit logs cannot be deleted. A reversal is a NEW row that points to the original; the database allows only one reversal per transaction (unique index).
- **Maker-checker**: reversals and adjustments always need a second admin. Employee deposits / withdrawals / account openings at or above a threshold (settings, default 10,000.00) need an admin. Approving and executing happen in one transaction, so a request can never be "approved but not done", and two admins approving at once execute it once.
- Transfers: password re-check, only to a saved beneficiary or your own other account, same currency, per-transfer and daily limits (atomic counter), optional beneficiary cooling-off period.
- No API accepts a balance. Unknown fields are rejected (`FIELD_NOT_ALLOWED`).

## Known limitations
- Limits and thresholds are plain minor-unit numbers; they are **not converted between currencies**.
- Daily transfer limit uses the **UTC day**.
- Transfers are customer-initiated only (no staff-assisted transfers yet). No scheduled or international transfers.
- An approval request cannot be edited (cancel it and make a new one). No expiry on pending requests.
- Employees cannot request account freeze/deactivate (admin only).
- A reversal fails if the receiver already spent the money (use an adjustment instead).
- Reports are capped at 5,000 rows per export (flagged with `truncated`). PDFs use plain built-in fonts (no non-Latin scripts).
- Email is fire-and-forget (no retry queue). Uploads go to Cloudinary in production (local disk in development). No virus scan on uploaded files (type is checked by content only).
- Rate limits are in memory per server process (they reset when the server restarts).
