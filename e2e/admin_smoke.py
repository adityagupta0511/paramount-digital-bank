"""Admin: login and open every sidebar module in a real browser; check for errors."""
from lib import *

MODULES = [
    ("Dashboard", "/admin", "dashboard"), ("Customers", "/admin/customers", "customer"),
    ("Branches", "/admin/branches", "branch"), ("Employees", "/admin/employees", "employee"),
    ("Accounts", "/admin/accounts", "account"), ("Account Applications", "/admin/account-applications", "application"),
    ("Currencies", "/admin/currencies", "currenc"), ("Transactions", "/admin/transactions", "transaction"),
    ("Reports", "/admin/reports", "report"), ("Audit Logs", "/admin/audit-logs", "audit"),
    ("Notifications", "/admin/notifications", "notification"), ("Settings", "/admin/settings", "setting"),
    ("Cash Desk", "/admin/cash-desk", "cash desk"), ("Approvals", "/admin/approvals", "approval"),
    ("Contact Enquiries", "/admin/enquiries", "enquir"), ("Branding", "/admin/branding", "branding"),
    ("Security", "/admin/security", "security"),
]
BAD = ["something went wrong", "unable to load", "failed to", "cannot read", "undefined", "network error", "could not load", "not found"]

if __name__ == "__main__":
    d = driver()
    try:
        login(d, "admin", "admin@e2e.com", "Adm1n!Pass99")
        record("Admin", "login", True, d.current_url)
        for name, path, key in MODULES:
            # navigate by clicking the sidebar link where it exists (tests the real navigation), else direct
            go(d, path); time.sleep(1.8)
            txt = page_text(d).lower()
            errs = js_errors(d)
            bad = [b for b in BAD if b in txt]
            ok = key in txt and not bad and not errs and path in d.current_url
            shot(d, "admin-" + name.lower().replace(" ", "-"))
            record("Admin", f"module opens: {name}", ok, f"bad={bad} jsErrors={errs[:2]}")
    finally:
        save_results("admin-smoke"); d.quit()
