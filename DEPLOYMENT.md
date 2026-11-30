# Paramount Bank deployment checklist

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
| An SMTP mail service | password-reset emails | host, user, password, from-address |

## Backend: Render
Create a **Blueprint** from the GitHub repo (uses `render.yaml`). Fill in the values marked "sync: false":

| Variable | Value |
|---|---|
| `DB_URL` | Atlas connection string for the production database |
| `CLIENT_URL` | your Vercel address, e.g. `https://my-bank.vercel.app` (no trailing slash) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | from the Cloudinary dashboard |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | from your mail provider (`SMTP_PORT` defaults to 587) |

Already set by `render.yaml`: `NODE_ENV=production`, `JWT_SECRET` (generated), `BCRYPT_ROUNDS=12`, `COOKIE_SAMESITE=lax`, `TRUST_PROXY_HOPS=2`, `STORAGE_DRIVER=cloudinary`.
Health check: `/api/health`.
Create the first two admins once from the Render shell: `ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_NAME=... npm run seed:admin` (run twice with different emails; reversals, adjustments and approvals need a second admin).

## Frontend: Vercel
Import the repo, **Root Directory `client`**, framework Vite (build `npm run build`, output `dist`).
- `client/.env.production` sets `VITE_API_URL=/api`. Nothing to configure in Vercel.
- `client/vercel.json` forwards `/api/*` to `https://paramount-bank-api.onrender.com/api/*`. **If Render shows a different service URL, edit that one `destination` line and redeploy.**
- Why: the browser then talks only to the Vercel domain, so the login and CSRF cookies are first-party and work in Safari and strict Chrome settings. (Cookies between two different sites are blocked there.)

After the first deploy: copy the exact Vercel origin into Render `CLIENT_URL` and redeploy the API.

## Alternative: your own domain
`app.example.com` (Vercel) + `api.example.com` (Render) are the same site. Then: `VITE_API_URL=https://api.example.com/api` in Vercel, remove the `/api` rewrite from `client/vercel.json`, and set `TRUST_PROXY_HOPS=1` in Render.

## If Chrome shows a red "Dangerous site" / "Deceptive site ahead" page
This is **Google Safe Browsing**, not a bug in the app. New public sites that look like a bank and ask for a password (especially on a shared `*.vercel.app` address) are often flagged automatically as possible phishing. Nothing in the code can switch the warning off; Google has to remove it. The site now shows a "demonstration project, not a real bank" notice on every public page, the login forms and the account-application form, and the Terms page says the same. Do this:
1. Click **Details** on the red page and note the exact reason (phishing / social engineering, or malware). Check other browsers to see if only Chrome / Safari / Firefox warn.
2. **Report it as a mistake**: https://safebrowsing.google.com/safebrowsing/report_error/ (enter the full site address).
3. **Request a review as the owner** (preferred, usually answered in about a day for phishing flags, up to several days): open https://search.google.com/search-console, add your site as a *URL prefix* property (`https://paramount-digital-bank.vercel.app`), verify it with the **HTML tag** method (add the given `<meta name="google-site-verification" ...>` line inside `<head>` of `client/index.html`, redeploy, then press Verify), open **Security & Manual Actions > Security issues** and press **Request review**. Say plainly that it is a student / demo project with a visible demo notice. Do not send repeated requests: after several rejected reviews Google blocks new ones for 30 days.
4. **Use your own domain** (a cheap `.com` or similar, added in Vercel > Settings > Domains). Shared `*.vercel.app` addresses are heavily abused for phishing and are reviewed more harshly. With a custom domain, set `CLIENT_URL` in Render to it, update `client/vercel.json` if needed and redeploy.
5. Never put real customer data, real card numbers or real bank branding (logos, regulator claims) on this demo.
Until the flag is removed, you can still open the site yourself via Details > "visit this unsafe site" for testing, but other visitors will keep seeing the warning.

## Production verification (do these once, by hand)
1. Open the Vercel site; public pages load and refreshing `/admin` or `/customer` does not 404.
2. `https://<your-vercel-domain>/api/health` answers `Paramount Bank API is running` (this proves the proxy works).
3. Log in as admin in **Safari** or a private window (checks first-party cookies).
4. Request a password reset for a test customer and confirm the email arrives and the link opens `/reset-password`.
5. Upload a test document as a customer, redeploy the API on Render, and confirm the document still downloads (proves Cloudinary storage).
6. Submit a test account application and confirm it shows in Admin > Account Applications.
7. Make a deposit, a withdrawal and a transfer on test accounts; download a receipt and a statement.
8. Run the backend tests only against a separate database whose name contains `test`, never production.

## What was NOT verified live (needs your accounts)
Real Cloudinary uploads, real SMTP delivery, the Vercel -> Render proxy and `TRUST_PROXY_HOPS=2`, and Render/Vercel builds were not run, because they need your accounts. Steps 2-5 above check each one.
