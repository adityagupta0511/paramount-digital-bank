# Browser end-to-end tests

Real headless Firefox (Selenium) drives the real React screens against the real API and a real MongoDB.
After each action the test reads the **database state through the API** (balances, statuses, files), so a screen that looks right but saves nothing fails.

## What is covered
| File | Covers |
|---|---|
| `admin_smoke.py` | admin login; all 12 admin modules + new pages open without JS errors |
| `workflows_staff.py` | employee forced password change, cash desk deposits/withdrawals, double-click safety, receipts, maker-checker approve / reject, employee blocked from admin APIs |
| `workflows_customer.py` | customer forced password change, beneficiaries, transfers (wrong password, over balance, triple click), own-account transfer, statements (PDF/CSV), receipts, document upload / download / delete / access control, isolation from other customers |
| `workflows_misc.py` | forgot / reset password by email link, contact enquiries (public form -> admin assigns -> employee resolves), public account application, branding and logo |
| `admin_modules.py` | accounts freeze / unfreeze, transactions filters + details, reports CSV/PDF, audit logs, notifications, settings, application review |
| `admin_crud.py` | branches, currencies, employees, customers: create, duplicate refused, edit, deactivate |

## Run them
Needs: Python 3, `pip install selenium requests pillow`, Firefox + geckodriver, Node, and a MongoDB replica set (see the main README).
Set `FIREFOX_BIN` and `GECKODRIVER_BIN` if they are not at the defaults in `lib.py`.

    # 1. API against a throw-away database (NOT production)
    cd server
    export NODE_ENV=development PORT=8080 DB_URL="mongodb://127.0.0.1:27017/paramount_e2e?replicaSet=rs0" \
           JWT_SECRET=e2e-secret-e2e-secret-e2e-secret-123456 CLIENT_URL=http://localhost:5173 \
           COOKIE_SAMESITE=lax BCRYPT_ROUNDS=4 UPLOAD_DIR=/tmp/e2e-uploads STORAGE_DRIVER=local
    ADMIN_EMAIL=admin@e2e.com ADMIN_PASSWORD='Adm1n!Pass99' ADMIN_NAME="E2E Admin" node utils/seedAdmin.js
    node server.js &

    # 2. web app
    cd ../client && VITE_API_URL=http://localhost:8080/api npx vite --port 5173 --host localhost &

    # 3. seed data, then run the suites IN THIS ORDER
    cd ../e2e && node seed.js > /tmp/seed.json
    python3 admin_smoke.py
    python3 workflows_staff.py
    python3 workflows_customer.py
    python3 workflows_misc.py
    python3 admin_modules.py
    python3 admin_crud.py

Rules: the data is shared, so run each suite once per fresh database (drop `paramount_e2e`, seed the admin, `node seed.js` again to repeat).
Restart the API between suites: login rate limits (20 attempts / 15 minutes / IP) are kept in memory and the suites log in many times.
Screenshots go to `e2e/shots/`, results to `e2e/results-*.json`.
