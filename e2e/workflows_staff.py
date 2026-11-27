"""Employee + Admin money workflows driven through the real UI, with DATABASE checks through the API."""
from lib import *
import glob

def balance(api, acc_id):
    st, j = api.call("GET", f"/accounts/{acc_id}")
    return j["data"]["balance"] if st == 200 else None

def search_and_pick(d, number):
    fill(d, "input[aria-label='Search accounts']", number)
    click_text(d, "Search")
    wait(d).until(EC.element_to_be_clickable((By.XPATH, f"//button[contains(., '{number}')]"))).click()

def money(d, kind, amount, desc=None):
    click_text(d, "Deposit" if kind == "deposit" else "Withdrawal")
    fill(d, "#cash-amount", amount)
    click_text(d, "Confirm deposit" if kind == "deposit" else "Confirm withdrawal")

adminapi = Api()
assert adminapi.login("admin", "admin@e2e.com", "Adm1n!Pass99") == 200
A1 = SEED["a1"]
NEW_EMP_PW = "Emp!NewPass456y"

emp = driver()
adm = driver()
try:
    # ---------- A. employee must change the bank-set password ----------
    login(emp, "employee", "emp@e2e.com", "Temp!Pass123x")
    wait(emp).until(lambda x: x.current_url.endswith("/employee/security"))
    record("Employee", "first login is forced to the change-password page", True, emp.current_url)
    wait_text(emp, "Your password was set by the bank")
    go(emp, "/employee/cash-desk"); time.sleep(1.5)
    record("Employee", "other pages are blocked until the password is changed", emp.current_url.endswith("/employee/security"), emp.current_url)
    # weak / mismatched passwords are refused in the UI
    fill(emp, "#current-password", "Temp!Pass123x"); fill(emp, "#new-password", "weak"); fill(emp, "#confirm-password", "weak")
    click_text(emp, "Change password", "button"); time.sleep(0.8)
    record("Employee", "weak new password is refused", "must be" in page_text(emp).lower(), "")
    fill(emp, "#new-password", NEW_EMP_PW); fill(emp, "#confirm-password", NEW_EMP_PW)
    click_text(emp, "Change password", "button")
    wait_text(emp, "Password changed")
    record("Employee", "password changed through the UI", True, "")
    st, j = Api().call("POST", "/auth/login", {"identifier": "emp@e2e.com", "password": "Temp!Pass123x", "role": "employee"}) if False else (None, None)
    chk = Api(); old = chk.login("employee", "emp@e2e.com", "Temp!Pass123x"); chk2 = Api(); new = chk2.login("employee", "emp@e2e.com", NEW_EMP_PW)
    record("Employee", "old password rejected, new one accepted (database)", old == 401 and new == 200, f"old={old} new={new}")
    go(emp, "/employee/cash-desk"); time.sleep(1.5)
    record("Employee", "pages unlocked after the change", emp.current_url.endswith("/employee/cash-desk"), emp.current_url)

    # ---------- B. deposit / withdrawal ----------
    b0 = balance(adminapi, A1)
    search_and_pick(emp, SEED["a1n"])
    money(emp, "deposit", "500.00")
    wait_text(emp, "Deposit completed")
    b1 = balance(adminapi, A1)
    record("Deposits", "small deposit completes and balance rises by exactly 500.00", b1 == b0 + 50000, f"{b0}->{b1}")
    shot(emp, "emp-deposit-done")
    for f in glob.glob(DOWNLOADS + "/*"): os.remove(f)
    click_text(emp, "Download receipt (PDF)")
    time.sleep(2.5)
    files = glob.glob(DOWNLOADS + "/*.pdf")
    ok = bool(files) and open(files[0], "rb").read(5) == b"%PDF-"
    record("Receipts", "receipt PDF downloads from the cash desk", ok, str([os.path.basename(f) for f in files]))

    # double click must not pay twice
    emp.execute_script("const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Confirm deposit'));")
    b2 = balance(adminapi, A1)
    fill(emp, "#cash-amount", "100.00")
    emp.execute_script("const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Confirm deposit'));b.click();b.click();b.click();")
    time.sleep(2.5)
    b3 = balance(adminapi, A1)
    record("Deposits", "triple click on Confirm deposits only once", b3 == b2 + 10000, f"{b2}->{b3}")

    # withdrawal that is too large for the balance
    click_text(emp, "Withdrawal")
    fill(emp, "#cash-amount", "9000.00")
    click_text(emp, "Confirm withdrawal"); time.sleep(1.5)
    b4 = balance(adminapi, A1)
    record("Withdrawals", "withdrawal above the balance is refused and balance is untouched", b4 == b3 and "insufficient" in page_text(emp).lower(), f"{b3}->{b4}; text has 'insufficient'={'insufficient' in page_text(emp).lower()}")
    fill(emp, "#cash-amount", "-5"); click_text(emp, "Confirm withdrawal"); time.sleep(0.8)
    record("Withdrawals", "negative amount is refused", "valid amount" in page_text(emp).lower() and balance(adminapi, A1) == b3, "")
    fill(emp, "#cash-amount", "200.00"); click_text(emp, "Confirm withdrawal")
    wait_text(emp, "Withdrawal completed")
    b5 = balance(adminapi, A1)
    record("Withdrawals", "valid withdrawal reduces the balance by exactly 200.00", b5 == b3 - 20000, f"{b3}->{b5}")

    # ---------- C. maker-checker ----------
    click_text(emp, "Deposit"); fill(emp, "#cash-amount", "15000.00"); click_text(emp, "Confirm deposit")
    wait_text(emp, "needs approval")
    b6 = balance(adminapi, A1)
    record("Approvals", "large deposit by employee is queued and does NOT change the balance", b6 == b5, f"{b5}->{b6}")
    click_text(emp, "Deposit"); fill(emp, "#cash-amount", "12000.00"); click_text(emp, "Confirm deposit")
    wait_text(emp, "needs approval")

    login(adm, "admin", "admin@e2e.com", "Adm1n!Pass99")
    go(adm, "/admin/approvals"); wait_text(adm, "Approve")
    shot(adm, "admin-approvals-pending")
    rows = adm.find_elements(By.XPATH, "//tbody/tr")
    record("Approvals", "admin sees both pending requests", len(rows) >= 2, f"rows={len(rows)}")
    # approve the first (15000)
    first = [r for r in rows if "15,000" in r.text][0]
    first.find_element(By.XPATH, ".//button[normalize-space()='Approve']").click()
    wait_text(adm, "approved and executed"); time.sleep(1)
    b7 = balance(adminapi, A1)
    record("Approvals", "approving executes the deposit exactly once", b7 == b6 + 1500000, f"{b6}->{b7}")
    # reject the second (12000)
    rows = adm.find_elements(By.XPATH, "//tbody/tr")
    sec = [r for r in rows if "12,000" in r.text and "Pending" in r.text][0]
    sec.find_element(By.XPATH, ".//button[normalize-space()='Reject']").click()
    fill(adm, "input[aria-label='Rejection reason']", "Cash not received")
    click_text(adm, "Confirm reject"); wait_text(adm, "No money was moved"); time.sleep(1)
    b8 = balance(adminapi, A1)
    record("Approvals", "rejecting changes nothing", b8 == b7, f"{b7}->{b8}")
    # employee side: status visible, no approve button
    go(emp, "/employee/approvals"); time.sleep(1.5)
    t = page_text(emp)
    record("Approvals", "employee sees Approved and Rejected requests but has no Approve button", "Approved" in t and "Rejected" in t and not emp.find_elements(By.XPATH, "//button[normalize-space()='Approve']"), "")
    shot(emp, "emp-approvals")
    # employee direct API access to admin approve is refused
    ea = Api(); ea.login("employee", "emp@e2e.com", NEW_EMP_PW)
    st, j = ea.call("GET", "/approvals")
    pend_id = None
    record("Employee", "employee cannot call admin endpoints directly", ea.call("GET", "/admin/dashboard")[0] == 403, "")
except Exception as e:
    import traceback; traceback.print_exc()
    record("Workflow", "script aborted", False, repr(e)[:300])
    shot(emp, "emp-failure"); shot(adm, "adm-failure")
finally:
    save_results("staff-workflows"); emp.quit(); adm.quit()
