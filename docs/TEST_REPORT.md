# Paramount Digital Bank - Final audit and test report

Everything below was run in the build environment (Node 22, MongoDB 7 replica set, headless Firefox) against throw-away databases.
"Not live-tested" means it needs an external account that was not available.

## Results

| Test Area | Status | Details |
|---|---|---|
| Admin modules (12) | **Pass** | All 12 sidebar modules plus the 5 new pages open without errors (18 checks, `admin_smoke.py`). Deeper browser tests: Customers / Branches / Employees / Currencies create, duplicate refused, edit, deactivate, search (17 checks, `admin_crud.py`); Accounts freeze / unfreeze, Transactions filters + search + details, Reports CSV and PDF, Audit Logs filter, Notifications, Settings save / discard / invalid value, Application review (23 checks, `admin_modules.py`). Dashboard is covered only by "opens without errors" plus backend report tests. |
| Employee module | **Pass** | Forced first-login password change, pages blocked until done, cash desk, approvals view, enquiries, direct calls to admin APIs return 403 (browser `workflows_staff.py`, 18 checks). Backend: every `/api/admin/*` route returns 403 for employees and customers; branch scope and assigned-customer rules covered by existing tests. |
| Customer module | **Pass** | Forced password change, dashboard, own accounts only, beneficiaries, transfers, own-account transfer, statements, receipts, document upload / download / delete, isolation from other customers (browser `workflows_customer.py`, 26 checks). Registration = public account application (saved and shown to admin; `workflows_misc.py`). |
| Deposits | **Pass** | Balance rises by exactly the amount; triple click deposits once (browser, checked in the database); large employee deposit queued without moving money; backend: validation, idempotency, parallel requests, rollback on injected failure. |
| Withdrawals | **Pass** | Over-balance and negative amounts refused with balance unchanged; exact deduction; backend: no negative balances under parallel requests, rollback on injected failure. |
| Transfers | **Pass** | Sender down / receiver up by the exact amount; wrong password, over balance, triple click (sent once after the fix), own-account transfer keeps total money. Backend: atomic debit+credit, rollback when the credit row, the transfer record or the first row fails, retry with the same key moves money exactly once, ledger sums equal balances. |
| Approvals | **Pass** | Queued request does not change the balance; approve executes exactly once; reject changes nothing; admin cannot approve own request (UI hides it, API refuses); employee has no approve button and gets 403. Backend: failed execution leaves the request pending, second approve does not pay again. |
| MongoDB replica-set | **Pass** | Local 1-node replica set (MongoDB 7.0). All backend tests ran, 0 skipped. Mutation check: with transactions disabled, 7 of 9 rollback tests fail. |
| Document storage | **Pass (local) / Not live-tested (Cloudinary)** | Local driver verified in the browser and tests. Cloudinary driver verified only with a fake Cloudinary (9 tests: private `authenticated` upload, signed download, failure handling, access control, env validation). Needs real credentials to confirm. |
| Security | **Pass** | 23 automated security tests (every non-public route needs login, admin routes 403 for other roles, JWT forgery / alg-none / HS512 / expired, CSRF, NoSQL injection, CORS, headers, rate limiting, per-IP lock-out, reset-token single use, error leakage, upload content checks). `npm audit`: 0 vulnerabilities in server and client (including dev tools). |
| Frontend build | **Pass** | `npm run build` succeeds. One chunk is 780 KB (loads slower; not an error). |
| Frontend unit tests | **Pass** | 41 tests, 7 files (`npm test` in `client`). Mutation check: breaking the idempotency-key reuse and the forced-password redirect makes tests fail. |
| Backend tests | **Pass** | `npm test` in `server`: **146 tests, 146 pass, 0 fail, 0 skipped**, one file at a time. |
| Browser end-to-end | **Pass** | **122 checks, 0 failures** in the final ordered run (18 + 18 + 26 + 20 + 23 + 17). |
| Deployment readiness | **Partly verified** | `render.yaml`, `client/vercel.json`, `client/.env.production`, env examples, health check, start / build scripts are consistent and the build runs. **Not live-tested:** Render and Vercel builds, the Vercel-to-Render proxy and `TRUST_PROXY_HOPS=2`, Cloudinary, SMTP delivery. Checklist in DEPLOYMENT.md. |

## Problems found and fixed
1. **Password reset was broken end to end.** The emailed link opened a page that did not exist. Added `/reset-password`.
2. **No way to change a password.** Employees and customers created by an admin got a temporary password with no screen to replace it. Added the Security page and a forced redirect on first login.
3. **Features with a backend and no screen:** deposits / withdrawals (Cash Desk), maker-checker approvals, receipts and statements, document upload, contact enquiries, login activity, logo / branding. All added.
4. **Account Applications page always empty.** It sent an empty `status=` filter and the server rejected it (422). The server now treats empty filters as "no filter" for every list; regression test covers all list routes.
5. **Settings page silently switched Email Notifications on** (the text "false" was treated as true). Fixed.
6. **Transfer page could send money more than once** on same-moment clicks or a retry after a timeout (new idempotency key on every click). Fixed with an instant lock and one key per transfer. Employee account opening got the same lock.
7. **Lock-out could be used against customers** (anyone could lock an account). Lock-out is now per account and IP; account-wide lock needs 4 times as many failures.
8. **Password-reset timing leaked which emails exist.** Email is now sent in the background.
9. JWT accepts HS256 only; `CLIENT_URL` trailing slash no longer breaks CORS; email sending has timeouts.
10. **Uploads on Render's disk would be lost on deploy.** Added Cloudinary storage (see README).
11. **Cross-site cookie risk** (Vercel + Render): `/api` is now forwarded through Vercel so cookies are first-party; `TRUST_PROXY_HOPS` added so rate limits and lock-outs still work per visitor.
12. `render.yaml` had no SMTP settings (no reset emails in production) and `.gitignore` would have excluded `client/.env.production`. Fixed.

## Chrome "Dangerous site" warning on the deployed site
Reported after the first deployment. It is a Google Safe Browsing decision about the public address, not an application error, and it cannot be removed by code. Changes made: a visible "demonstration project, not a real bank" notice on every public page, the login forms and the account-application form; page title and description say "Demo"; `robots.txt` keeps the private areas out of search; 122 browser checks and 41 unit tests were rerun after the change. The steps to get the warning lifted (Search Console review, "Report incorrect phishing warning", custom domain) are in DEPLOYMENT.md. Whether Google lifts it is outside our control and was not tested.

## Cleanup in this version
Removed the stale folders `branding-backup/` and `currency-integration-backup/` (old copies of files that are now part of the app; nothing referenced them), an empty `App.css`, and empty placeholder folders in `client/src`.

## Known limitations and risks
- **Not live-tested:** Cloudinary, SMTP, Render / Vercel deploys, the proxy setup, `TRUST_PROXY_HOPS=2` (see DEPLOYMENT.md steps 2-5).
- Browser tests ran in Firefox only. Layout was checked at desktop size only; mobile layouts were not tested.
- Rate limits and per-process counters live in server memory and reset on restart. Several server instances would not share them.
- Account opening by staff has no server-side idempotency key (a UI lock prevents double submits, but two separate requests would create two accounts).
- Login limit is 20 attempts per 15 minutes per IP: many staff behind one office IP share it.
- Unit tests cover the new screens; the older admin / employee pages are covered by the browser tests only.
- Email notifications are fire-and-forget (no retry queue). No virus scanning of uploads (file type is checked by content).
- Credentials that were in the original ZIP must be rotated by you (DEPLOYMENT.md). They were not copied into the final ZIP.
