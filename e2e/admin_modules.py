"""Admin: Accounts, Transactions, Reports (CSV/PDF), Audit Logs, Notifications, Settings, Applications - in the browser."""
from lib_ui import *
import glob, csv, io

api = Api(); assert api.login("admin", "admin@e2e.com", "Adm1n!Pass99") == 200
d = driver()
def clear_dl():
    for f in glob.glob(DOWNLOADS + "/*"): os.remove(f)
def confirm_any():
    time.sleep(0.8)
    try: d.switch_to.alert.accept(); return
    except Exception: pass
    d.execute_script("""const b=[...document.querySelectorAll('button')].filter(x=>x.offsetParent&&/^(Confirm|Yes|Freeze|Unfreeze|Activate|Deactivate|Yes, .*)/.test(x.textContent.trim()));if(b.length)b[b.length-1].click();""")

try:
    login(d, "admin", "admin@e2e.com", "Adm1n!Pass99")
    st, j = api.call("GET", "/accounts?limit=50"); accounts = j["data"]
    acc = [a for a in accounts if a["type"] == "savings"][0]; acc_id = acc["_id"]

    # ---------- Accounts: freeze / unfreeze ----------
    go(d, "/admin/accounts"); time.sleep(2)
    rows = [r for r in d.find_elements(By.XPATH, "//tbody/tr") if acc["accountNumber"] in r.text]
    rows[0].find_element(By.CSS_SELECTOR, "button[title='View account'],button[aria-label='View account']").click(); time.sleep(1.5)
    click_text(d, "Freeze Account"); fill(d, "textarea", "Suspicious activity check"); click_text(d, "Confirm Change"); time.sleep(2.5)
    st, j = api.call("GET", f"/accounts/{acc_id}")
    record("Accounts", "Freeze Account saves to the database", j["data"]["status"] == "frozen", j["data"]["status"])
    st, j = api.call("POST", "/deposits", {"account": acc_id, "amount": "10.00"}, {"Idempotency-Key": "frz-" + str(time.time()).replace(".", "")})
    record("Accounts", "a frozen account refuses deposits", st >= 400, f"status={st}")
    shot(d, "admin-accounts-frozen")
    go(d, "/admin/accounts"); time.sleep(2)
    rows = [r for r in d.find_elements(By.XPATH, "//tbody/tr") if acc["accountNumber"] in r.text]
    rows[0].find_element(By.CSS_SELECTOR, "button[title='View account'],button[aria-label='View account']").click(); time.sleep(1.5)
    btns = [b.text.strip() for b in d.find_elements(By.TAG_NAME, "button") if b.is_displayed()]
    unfreeze = [b for b in btns if b.startswith(("Unfreeze", "Activate"))]
    record("Accounts", "a frozen account offers an Unfreeze/Activate action", bool(unfreeze), str(btns[-4:]))
    if unfreeze:
        click_text(d, unfreeze[0]); time.sleep(1)
        ta = [t for t in d.find_elements(By.TAG_NAME, "textarea") if t.is_displayed()]
        if ta: ta[0].send_keys("Check finished")
        click_text(d, "Confirm Change"); time.sleep(2.5)
    st, j = api.call("GET", f"/accounts/{acc_id}")
    record("Accounts", "Unfreeze saves to the database", j["data"]["status"] == "active", j["data"]["status"])

    # ---------- Transactions ----------
    st, j = api.call("GET", "/transactions?limit=100"); txs = j["data"]
    go(d, "/admin/transactions"); time.sleep(2.5)
    t = page_text(d)
    record("Transactions", "list shows ledger rows from the database", len(d.find_elements(By.XPATH, "//tbody/tr")) >= 1 and txs[0]["reference"] in t, f"api={len(txs)}")
    Select(d.find_elements(By.TAG_NAME, "select")[0]).select_by_visible_text("Withdrawal"); time.sleep(1.5)
    n_ui = len(d.find_elements(By.XPATH, "//tbody/tr")); n_api = len([x for x in txs if x["type"] == "withdrawal"])
    record("Transactions", "type filter matches the database", n_ui == n_api or "No transactions" in page_text(d) and n_api == 0, f"ui={n_ui} api={n_api}")
    Select(d.find_elements(By.TAG_NAME, "select")[0]).select_by_visible_text("All Transaction Types"); time.sleep(1.2)
    ref = txs[0]["reference"]
    fill(d, "input[placeholder^='Search reference']", ref); click_text(d, "Search"); time.sleep(2)
    rows = d.find_elements(By.XPATH, "//tbody/tr")
    record("Transactions", "search by reference finds exactly that transaction", len(rows) == 1 and ref in rows[0].text, f"rows={len(rows)}")
    rows[0].find_element(By.XPATH, ".//button[normalize-space()='View']").click(); time.sleep(1.5)
    record("Transactions", "View opens the transaction details", ref in page_text(d) and "Reference" in page_text(d) or "Details" in page_text(d), "")
    shot(d, "admin-transaction-view")

    # ---------- Reports ----------
    go(d, "/admin/reports"); time.sleep(2)
    click_text(d, "Generate Report"); time.sleep(2.5)
    record("Reports", "Generate Report shows rows", len(d.find_elements(By.XPATH, "//tbody/tr")) >= 1, f"rows={len(d.find_elements(By.XPATH, '//tbody/tr'))}")
    shot(d, "admin-reports")
    clear_dl(); click_text(d, "CSV"); time.sleep(3.5)
    files = glob.glob(DOWNLOADS + "/*.csv")
    rows_csv = list(csv.reader(io.StringIO(open(files[0], encoding="utf-8-sig").read()))) if files else []
    record("Reports", "CSV export downloads with a header and data rows", len(rows_csv) >= 2, f"files={[os.path.basename(f) for f in files]} rows={len(rows_csv)}")
    clear_dl(); click_text(d, "PDF"); time.sleep(3.5)
    pdfs = glob.glob(DOWNLOADS + "/*.pdf")
    record("Reports", "PDF export downloads and is a real PDF", bool(pdfs) and open(pdfs[0], "rb").read(5) == b"%PDF-", str([os.path.basename(f) for f in pdfs]))
    Select(d.find_elements(By.TAG_NAME, "select")[0]).select_by_visible_text("Fund Transfer Report"); click_text(d, "Generate Report"); time.sleep(2.5)
    record("Reports", "other report types generate without errors", "unable" not in page_text(d).lower() and "failed" not in page_text(d).lower(), "")
    cust = Api(); assert cust.login("customer", "cust1@e2e.com", "Cust!NewPass789z") == 200
    record("Reports", "customers cannot call the report API", cust.call("GET", "/reports/transactions")[0] in (403, 404), "")

    # ---------- Audit logs ----------
    st, j = api.call("GET", "/admin/audit-logs?limit=100"); logs = j["data"]
    go(d, "/admin/audit-logs"); time.sleep(2.5)
    record("Audit logs", "list shows recorded actions (branch/currency/employee/customer creation)", len(logs) >= 5 and len(d.find_elements(By.XPATH, "//tbody/tr")) >= 1, f"api={len(logs)}")
    shot(d, "admin-audit")
    fill(d, "input[placeholder^='e.g. auth']", "auth.login"); click_text(d, "Apply Filters"); time.sleep(2)
    rows = d.find_elements(By.XPATH, "//tbody/tr")
    record("Audit logs", "action filter returns only matching rows", len(rows) >= 1 and all("auth.login" in r.text for r in rows), f"rows={len(rows)}")
    click_text(d, "Clear Filters"); time.sleep(1.5)
    record("Audit logs", "audit trail includes a record of the freeze", any("freeze" in (x.get("action") or "") or "status" in (x.get("action") or "") for x in api.call("GET", "/admin/audit-logs?limit=100")[1]["data"]), "")

    # ---------- Notifications ----------
    st, j = api.call("GET", "/notifications?limit=50")
    go(d, "/admin/notifications"); time.sleep(2.5)
    record("Notifications", "page lists notifications", "notification" in page_text(d).lower(), f"api_total={len(j.get('data') or [])}")
    if any(b.text.strip() == "Mark All as Read" and b.is_enabled() for b in d.find_elements(By.TAG_NAME, "button")):
        click_text(d, "Mark All as Read"); time.sleep(2)
    st, j = api.call("GET", "/notifications?limit=100")
    unread = [n for n in (j.get("data") or []) if not n.get("read") and not n.get("isRead")]
    record("Notifications", "Mark All as Read saves to the database", len(unread) == 0, f"unread={len(unread)}")

    # ---------- Settings ----------
    st, before = api.call("GET", "/admin/settings"); before = before["data"]
    go(d, "/admin/settings"); time.sleep(2.5)
    boxes = [b.is_selected() for b in d.find_elements(By.CSS_SELECTOR, "input[type=checkbox]") if b.is_displayed()]
    record("Settings", "yes/no switches show the saved value (regression: disabled looked enabled)", boxes == [before["notifications"]["emailEnabled"], before["notifications"]["inAppEnabled"]], f"ui={boxes} db={before['notifications']}")
    nums = [i for i in d.find_elements(By.CSS_SELECTOR, "input[type=number]") if i.is_displayed()]
    old = nums[0].get_attribute("value")
    new = str(int(float(old or 0)) + 1)
    set_value(d, "input[type=number]", new); time.sleep(0.5)
    click_text(d, "Save Settings"); time.sleep(2.5)
    st, after = api.call("GET", "/admin/settings"); after = after["data"]
    import json as _j
    flat = lambda o, p="": {k2: v2 for k, v in o.items() for k2, v2 in (flat(v, p + k + ".").items() if isinstance(v, dict) else [(p + k, v)])}
    fb, fa = flat(before), flat(after)
    changed = [k for k in fa if fa[k] != fb.get(k) and k not in ("updatedAt", "updatedBy", "__v")]
    record("Settings", "changing one value and saving changes exactly that value in the database", len(changed) == 1, f"changed={changed} {old}->{new}")
    go(d, "/admin/settings"); time.sleep(2); set_value(d, "input[type=number]", "999999"); click_text(d, "Discard Changes"); time.sleep(1)
    st, after2 = api.call("GET", "/admin/settings")
    record("Settings", "Discard Changes does not save", flat(after2["data"]) == fa or [k for k in flat(after2["data"]) if flat(after2["data"])[k] != fa.get(k) and k not in ("updatedAt","updatedBy")] == [], "")
    # invalid value must be refused by the server
    st, r = api.call("PATCH", "/admin/settings", {"security": {"maxLoginAttempts": -5}})
    record("Settings", "server refuses an invalid value", st in (400, 422), f"status={st}")
    st, r = api.call("PATCH", "/admin/settings", {"security": {"maxLoginAttempts": int(old) if old.isdigit() else 5}})

    # ---------- Account applications ----------
    st, j = api.call("GET", "/admin/account-applications")
    go(d, "/admin/account-applications"); time.sleep(2.5)
    if j["data"]:
        d.find_element(By.XPATH, "//tbody/tr//button[contains(.,'Review')]").click(); time.sleep(1)
        d.find_element(By.CSS_SELECTOR, "textarea").send_keys("Documents look fine")
        click_text(d, "Save review"); time.sleep(2.5)
        st, j2 = api.call("GET", "/admin/account-applications")
        record("Applications", "review status and note save to the database", j2["data"][0]["status"] == "reviewing" and "Documents" in (j2["data"][0].get("reviewNote") or ""), j2["data"][0]["status"])
    else:
        record("Applications", "review status and note save to the database", False, "no application in this database (run misc suite first)")
except Exception as e:
    import traceback; traceback.print_exc()
    record("Workflow", "script aborted", False, repr(e)[:300]); shot(d, "modules-failure")
finally:
    save_results("admin-modules"); d.quit()
