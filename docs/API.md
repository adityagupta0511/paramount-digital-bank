# Paramount Bank API

Base URL: `http://localhost:8080` . All paths start with `/api`. JSON in, JSON out.

## How to call the API

1. `GET /api/auth/csrf` -> keep the cookies, read `data.csrfToken`.
2. Send `X-CSRF-Token: <token>` on every **POST / PUT / PATCH / DELETE**.
3. Log in with `POST /api/auth/login` (`{identifier, password, role}`). The session is an HTTP-only cookie. Send cookies with every call (`credentials: 'include'`).
4. Money in **requests** can be a number or string in normal units (`"100.50"`). Money in **responses** is an **integer in minor units** (10050) plus a `...Formatted` text. Settings values are minor units.
5. `Idempotency-Key: <8-100 chars>` is required on deposits, withdrawals and transfers. The same key twice never moves money twice.

## Response shape

```json
{ "success": true, "message": "...", "data": {}, "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 1 } }
{ "success": false, "message": "...", "code": "INSUFFICIENT_FUNDS", "details": [] }
```

Status codes: 200 ok, 201 created, **202 sent for approval (nothing changed yet)**, 400 bad input, 401 not logged in, 403 not allowed, 404 not found (also used when a record belongs to someone else), 409 conflict (duplicate, insufficient funds, already done), 413 file too large, 422 validation error, 429 too many requests.

List endpoints accept: `page`, `limit` (max 100; reports 500), `search`, `sortBy`, `order=asc|desc`, `from`, `to` (ISO dates) and endpoint-specific filters.

## Endpoints (100)

### Health & Authentication

| Method | Path | Who | What |
|---|---|---|---|
| GET | `/api/health` | Public | Server is running |
| GET | `/api/auth/csrf` | Public | Get the CSRF token (send it back in the `X-CSRF-Token` header on every POST/PUT/PATCH/DELETE) |
| POST | `/api/auth/login` | Public | Log in as admin / employee / customer (HTTP-only cookie) |
| POST | `/api/auth/forgot-password` | Public | Email a reset link (same answer for unknown emails) |
| POST | `/api/auth/reset-password` | Public | Set a new password with the emailed token |
| POST | `/api/auth/logout` | All logged in | Log out |
| GET | `/api/auth/me` | All logged in | Who am I |
| GET | `/api/auth/login-activity` | All logged in | My last 20 logins |
| POST | `/api/auth/change-password` | All logged in | Change my password |

### Admin

| Method | Path | Who | What |
|---|---|---|---|
| GET | `/api/admin/dashboard` | Admin (view_reports) | Totals, volumes per currency, branch stats, monthly summary, account-type distribution, recent transactions |
| GET | `/api/admin/settings` | Admin (manage_settings) | Read security / limits / approval thresholds / notification settings |
| PATCH | `/api/admin/settings` | Admin (manage_settings) | Update settings (money in minor units) |
| GET | `/api/admin/audit-logs` | Admin (manage_settings) | Audit trail (filter by actor, action prefix, dates) |

### Employees

| Method | Path | Who | What |
|---|---|---|---|
| GET | `/api/employees/me` | Employee | My profile |
| PATCH | `/api/employees/me` | Employee | Update my phone / address only |
| GET | `/api/employees/me/dashboard` | Employee | My statistics |
| POST | `/api/employees` | Admin (manage_employees) | Create employee |
| GET | `/api/employees` | Admin (manage_employees) | List / search / filter employees |
| GET | `/api/employees/:id` | Admin (manage_employees) | Employee details |
| PATCH | `/api/employees/:id` | Admin (manage_employees) | Update employee |
| PATCH | `/api/employees/:id/status` | Admin (manage_employees) | Activate / deactivate |
| PATCH | `/api/employees/:id/branch` | Admin (manage_employees) | Assign branch |
| PUT | `/api/employees/:id/permissions` | Admin (manage_employees) | Set permissions (never your own) |
| POST | `/api/employees/:id/reset-password` | Admin (manage_employees) | Reset password |
| GET | `/api/employees/:id/activity` | Admin (manage_employees) | Employee activity log |

### Customers

| Method | Path | Who | What |
|---|---|---|---|
| GET | `/api/customers/me/dashboard` | Customer | Balances, recent transactions, monthly income/expense |
| GET | `/api/customers/me` | Customer | My profile |
| PATCH | `/api/customers/me` | Customer | Update my phone / address only |
| GET | `/api/customers/me/accounts` | Customer | My accounts |
| GET | `/api/customers/me/accounts/:id` | Customer (owner) | One of my accounts |
| GET | `/api/customers/me/accounts/:id/balance` | Customer (owner) | Balance |
| GET | `/api/customers/me/transactions` | Customer | My transactions (search, filters, pagination) |
| GET | `/api/customers/me/transactions/:id` | Customer (owner) | One of my transactions |
| POST | `/api/customers` | Admin / Employee (manage_customers / manage_assigned_customers) | Register customer (employee: own branch only) |
| GET | `/api/customers` | Admin / Employee | List / search customers (employee: own branch) |
| GET | `/api/customers/:id` | Admin / Employee | Customer details |
| PATCH | `/api/customers/:id` | Admin / Employee | Update customer (employee: phone, address only) |
| PATCH | `/api/customers/:id/status` | Admin (manage_customers) | Activate / deactivate |
| GET | `/api/customers/:id/accounts` | Admin / Employee | Customer's accounts |
| GET | `/api/customers/:id/transactions` | Admin (manage_transactions) / Employee (view_assigned_transactions) | Customer's transactions |

### Accounts

| Method | Path | Who | What |
|---|---|---|---|
| POST | `/api/accounts` | Admin (manage_accounts) / Employee (create_accounts) | Create account. Employee + big opening balance = approval request (202) |
| GET | `/api/accounts` | Admin / Employee (branch) | List / search / filter accounts |
| GET | `/api/accounts/:id` | Admin / Employee (branch) | Account details |
| PATCH | `/api/accounts/:id/status` | Admin (manage_accounts) | Activate / freeze / deactivate (reason required) |
| POST | `/api/accounts/:id/adjustments` | Admin (manage_transactions) | Request an adjustment (202, another admin must approve) |

### Transactions, Deposits, Withdrawals

| Method | Path | Who | What |
|---|---|---|---|
| GET | `/api/transactions` | Admin (manage_transactions) / Employee (view_assigned_transactions) | List / search / filter ledger |
| GET | `/api/transactions/:id` | Admin / Employee (branch) | Transaction details |
| POST | `/api/transactions/:id/reverse` | Admin (manage_transactions) | Request a reversal (202, another admin must approve) |
| POST | `/api/deposits` | Admin / Employee (process_deposits) | Deposit. Needs `Idempotency-Key`. Employee + big amount = 202 request |
| GET | `/api/deposits` | Admin / Employee | Deposit history |
| POST | `/api/withdrawals` | Admin / Employee (process_withdrawals) | Withdrawal. Needs `Idempotency-Key`. Employee + big amount = 202 request |
| GET | `/api/withdrawals` | Admin / Employee | Withdrawal history |

### Transfers & Beneficiaries

| Method | Path | Who | What |
|---|---|---|---|
| POST | `/api/transfers` | Customer (transfer_own_funds) | Send money. Needs `Idempotency-Key` + password |
| GET | `/api/transfers` | Customer: own / Employee: branch / Admin: all | Transfer history |
| GET | `/api/transfers/:id` | Same as above | Transfer details |
| POST | `/api/transfers/:id/reverse` | Admin (manage_transactions) | Request a transfer reversal (202) |
| POST | `/api/beneficiaries/verify` | Customer | Check an account number (masked name only) |
| POST | `/api/beneficiaries` | Customer | Add beneficiary (password required) |
| GET | `/api/beneficiaries` | Customer | My beneficiaries |
| GET | `/api/beneficiaries/:id` | Customer (owner) | One beneficiary |
| PATCH | `/api/beneficiaries/:id` | Customer (owner) | Change nickname only |
| DELETE | `/api/beneficiaries/:id` | Customer (owner) | Remove (soft delete) |

### Approvals (maker-checker)

| Method | Path | Who | What |
|---|---|---|---|
| GET | `/api/approvals` | Admin: all / Employee: own | List approval requests |
| GET | `/api/approvals/:id` | Admin / Employee (own) | One request |
| POST | `/api/approvals/:id/cancel` | The person who made it | Cancel own pending request |
| POST | `/api/approvals/:id/approve` | Admin (approve_requests), never the requester | Approve and execute |
| POST | `/api/approvals/:id/reject` | Admin (approve_requests), never the requester | Reject (reason required) |

### Branches

| Method | Path | Who | What |
|---|---|---|---|
| POST | `/api/branches` | Admin (manage_branches) | Create branch |
| GET | `/api/branches` | Admin (manage_branches) | List branches |
| GET | `/api/branches/:id` | Admin (manage_branches) | Branch with counts |
| PATCH | `/api/branches/:id` | Admin (manage_branches) | Update branch |
| PATCH | `/api/branches/:id/status` | Admin (manage_branches) | Activate / deactivate |
| POST | `/api/branches/:id/employees` | Admin (manage_branches) | Assign employees |
| GET | `/api/branches/:id/employees` | Admin (manage_branches) | Branch employees |
| GET | `/api/branches/:id/customers` | Admin (manage_branches) | Branch customers |
| GET | `/api/branches/:id/accounts` | Admin (manage_branches) | Branch accounts |

### Currencies

| Method | Path | Who | What |
|---|---|---|---|
| GET | `/api/currencies` | All logged in | List currencies |
| GET | `/api/currencies/:id` | All logged in | One currency |
| POST | `/api/currencies` | Admin (manage_currencies) | Create currency |
| PATCH | `/api/currencies/:id` | Admin (manage_currencies) | Update currency |
| PATCH | `/api/currencies/:id/status` | Admin (manage_currencies) | Activate / deactivate |
| PUT | `/api/currencies/:id/default` | Admin (manage_currencies) | Set default currency |

### Branding & Notifications

| Method | Path | Who | What |
|---|---|---|---|
| GET | `/api/branding` | Public | Bank name, tagline, contact, footer, logo URL |
| GET | `/api/branding/logo` | Public | The logo image |
| PATCH | `/api/branding` | Admin (manage_branding) | Update branding text |
| GET | `/api/notifications` | All logged in | My notifications (+ unread count) |
| PATCH | `/api/notifications/read-all` | All logged in | Mark all as read |
| PATCH | `/api/notifications/:id/read` | All logged in | Mark one as read |

### Receipts, Statements, Reports

| Method | Path | Who | What |
|---|---|---|---|
| GET | `/api/receipts/transactions/:id` | Customer (owner) / Employee (branch) / Admin | Receipt PDF (`?format=json` for data) |
| GET | `/api/receipts/transfers/:id` | Customer (sender or receiver) / Employee (branch) / Admin | Transfer receipt PDF |
| GET | `/api/statements/accounts/:id` | Customer (owner) / Employee (branch) / Admin | Statement. `?from&to&format=pdf|csv|json` |
| GET | `/api/reports/:kind` | Admin (view_reports) | `kind`: transactions, deposits, withdrawals, transfers, daily, monthly, accounts, customers, employees, branches. Filters: from, to, branch, type, status. `format=json|csv|pdf` |

### Uploads

| Method | Path | Who | What |
|---|---|---|---|
| POST | `/api/uploads/me/documents` | Customer | Upload my identity / address / profile document (multipart: `file`, `kind`) |
| GET | `/api/uploads/me/documents` | Customer | List my documents |
| POST | `/api/uploads/me/profile-image` | Customer / Employee | Upload my profile image (replaces the old one) |
| POST | `/api/uploads/branding/logo` | Admin (manage_branding) | Upload the bank logo (PNG/JPEG) |
| POST | `/api/uploads/customers/:customerId/documents` | Admin / Employee (manage_assigned_customers, own branch) | Upload a customer's document |
| GET | `/api/uploads/customers/:customerId/documents` | Admin / Employee (view_customer_documents, own branch) | List a customer's documents |
| GET | `/api/uploads/:id/download` | Owner / Admin / Employee (view_customer_documents, same branch) | Download a private file |
| DELETE | `/api/uploads/:id` | Owner (own uploads) / Admin / Employee (manage_assigned_customers, same branch) | Delete a file |

## Error codes you will see

`INVALID_CREDENTIALS`, `ACCOUNT_LOCKED`, `ACCOUNT_INACTIVE`, `CSRF_INVALID`, `VALIDATION_ERROR`, `FIELD_NOT_ALLOWED`, `PERMISSION_DENIED`, `INSUFFICIENT_FUNDS`, `ACCOUNT_NOT_ACTIVE`, `DUPLICATE_ACCOUNT`, `IDEMPOTENCY_CONFLICT`, `SAME_ACCOUNT`, `CURRENCY_MISMATCH`, `LIMIT_EXCEEDED`, `DAILY_LIMIT_EXCEEDED`, `INVALID_PASSWORD`, `BENEFICIARY_NOT_READY`, `BENEFICIARY_INACTIVE`, `RECEIVER_NOT_ACTIVE`, `SELF_APPROVAL`, `ALREADY_REVIEWED`, `ALREADY_REVERSED`, `NOT_REVERSIBLE`, `DUPLICATE_REQUEST`, `FILE_TYPE_NOT_ALLOWED`, `FILE_TYPE_MISMATCH`, `FILE_TOO_LARGE`, `TOO_MANY_FILES`.
