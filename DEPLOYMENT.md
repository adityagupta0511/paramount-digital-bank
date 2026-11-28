# Paramount Bank deployment checklist

> **Public deployment safety notice:** This deployment is for an educational software portfolio demonstration only. The application is not a real financial institution and must never collect real customer credentials, identity documents, or financial information. Use fictional test accounts and test data only. Do not describe it as a production banking service.

## Before pushing
- Keep `.env`, `.env.local`, `node_modules`, build output and uploaded customer documents out of Git (`.gitignore` already does).
- **Rotate** any database password, JWT secret, SMTP password or API key that was ever inside an uploaded ZIP or committed file. In MongoDB Atlas: Database Access > Edit user > new password. JWT secret: generate a new 64-character value (Render does this for a new Blueprint). Update the values in Render; old sessions stop working, which is the point.
- Do not use real customer identity documents or production banking data in tests.

## What you need (external accounts)
| Service | Why | You provide |
|---|---|---|
| MongoDB Atlas | database (a replica set, needed for transactions) | `DB_URL` |
| Render | runs the API (`render.yaml`) | GitHub access |
| Vercel | serves the web app | GitHub access |
| Cloudinary | keeps uploaded documents (Render's disk is wiped on deploy) | cloud name, API key, API secret |
| An SMTP mail service | password-reset emails in private staging only | host, user, password, from-address |

## Backend: Render
Create a **Blueprint** from the GitHub repo (uses `render.yaml`). Fill in the values marked "sync: false":

| Variable | Value |
|---|---|
| `DB_URL` | Atlas connection string for a private staging database (not used while public portfolio mode is enabled) |
| `CLIENT_URL` | your Vercel origin, e.g. `https://my-bank.vercel.app` (no trailing slash; used in private interactive staging) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | from the Cloudinary dashboard (only needed for private staging with uploads enabled) |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | add manually only if you later enable private interactive staging (`PUBLIC_PORTFOLIO_MODE=false`) |

Already set by `render.yaml`: `NODE_ENV=production` and `PUBLIC_PORTFOLIO_MODE=true`. The JWT, database, proxy, storage, and mail settings are only used if you deliberately create a private interactive staging deployment.

**Public safety mode:** the hosted portfolio deployment serves `/api/health` only; all other API endpoints return `503`. Public sign-in, password reset, account application, contact submission, and banking operations are disabled. The complete backend remains in the repository and can be run locally with `PUBLIC_PORTFOLIO_MODE=false` and synthetic test data.
Health check: `/api/health`.
Only for a **private interactive staging** deployment after setting `PUBLIC_PORTFOLIO_MODE=false`: create the first two admins from the Render shell using `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` (run twice with different emails; reversals, adjustments and approvals need a second admin). Do not seed real customer data into the public portfolio deployment.

## Frontend: Vercel
Import the repo, **Root Directory `client`**, framework Vite (build `npm run build`, output `dist`).
- `client/.env.production` sets `VITE_API_URL=/api`. Nothing to configure in Vercel.
- `client/vercel.json` forwards `/api/*` to `https://paramount-bank-api.onrender.com/api/*`. **If Render shows a different service URL, edit that one `destination` line and redeploy.**
- Why: the Vercel proxy keeps API paths same-origin. This is retained for private staging; the public portfolio build makes no interactive API requests.

For private staging only: copy the exact Vercel origin into Render `CLIENT_URL` and redeploy the API.

## Alternative: your own domain
`app.example.com` (Vercel) + `api.example.com` (Render) are the same site. Then: `VITE_API_URL=https://api.example.com/api` in Vercel, remove the `/api` rewrite from `client/vercel.json`, and set `TRUST_PROXY_HOPS=1` in Render.

## Production verification (do these once, by hand)
1. Open the Vercel site; public pages load and refreshing `/admin` or `/customer` redirects to the public project overview.
2. `https://<your-vercel-domain>/api/health` answers `Paramount Bank API is running` (this proves the proxy works).
3. Confirm `/api/auth/login`, `/api/contact`, and `/api/account-applications` return `503` in public portfolio mode.
4. Confirm `/login`, `/forgot-password`, and `/reset-password` redirect to the project overview and no public page contains credential fields.
5. The complete authenticated workflows (logins, account operations, uploads, email, transfers, approvals, statements) must be tested locally or in a private staging deployment with synthetic data and `PUBLIC_PORTFOLIO_MODE=false`.
6. Run backend tests only against a separate database whose name contains `test`, never production.

## What was NOT verified live (needs your accounts)
The Vercel and Render deployments, Vercel-to-Render health proxy, and Search Console review were not run from this audit environment. Cloudinary and SMTP are not required in public portfolio mode; test them only in private staging with synthetic data.
