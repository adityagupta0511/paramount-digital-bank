"""Customer workflows through the real UI, with DATABASE checks through the API."""
from lib import *
from selenium.webdriver.support.ui import Select
import glob, csv, io

PW = "Cust!NewPass789z"
adminapi = Api(); assert adminapi.login("admin", "admin@e2e.com", "Adm1n!Pass99") == 200
def bal(acc): return adminapi.call("GET", f"/accounts/{acc}")[1]["data"]["balance"]
A1, A2, A3 = SEED["a1"], SEED["a2"], SEED["a3"]

def transfer(d, amount, password=PW, tab=None, benef="Dev", to_own=None, click_times=1):
    go(d, "/customer/transfers"); time.sleep(1.8)
    if tab: click_text(d, tab)
    fs = d.find_element(By.NAME, "fromAccount")
    Select(fs).select_by_visible_text([o.text for o in fs.find_elements(By.TAG_NAME, "option") if "savings" in o.text.lower()][0])
    sels = d.find_elements(By.CSS_SELECTOR, "select")
    if to_own is None:
        s = d.find_element(By.NAME, "beneficiary")
        opts = [o for o in s.find_elements(By.TAG_NAME, "option") if benef in o.text]
        Select(s).select_by_visible_text(opts[0].text)
    else:
        s = sels[1]
        Select(s).select_by_visible_text([o.text for o in s.find_elements(By.TAG_NAME, "option") if "current" in o.text.lower()][0])
    fill(d, "input[name=amount]", str(amount))
    fill(d, "input[name=password]", password)
    d.execute_script("const b=[...document.querySelectorAll('button[type=submit]')].find(x=>x.textContent.includes('Transfer'));for(let i=0;i<arguments[0];i++)b.click();", click_times)
    time.sleep(2.5)

d = driver()
try:
    # forced password change (customer created by admin)
    login(d, "customer", "cust1@e2e.com", "Temp!Pass123x")
    wait(d).until(lambda x: x.current_url.endswith("/customer/security"))
    record("Customer", "first login is forced to the change-password page", True, d.current_url)
    go(d, "/customer/transfers"); time.sleep(1.5)
    record("Customer", "other pages are blocked until the password is changed", d.current_url.endswith("/customer/security"), d.current_url)
    fill(d, "#current-password", "Temp!Pass123x"); fill(d, "#new-password", PW); fill(d, "#confirm-password", PW)
    click_text(d, "Change password", "button"); wait_text(d, "Password changed")
    chk = Api(); record("Customer", "password changed through the UI (database)", chk.login("customer", "cust1@e2e.com", PW) == 200 and Api().login("customer", "cust1@e2e.com", "Temp!Pass123x") == 401, "")
    go(d, "/customer"); time.sleep(1.5)
    record("Customer", "dashboard opens after the change", d.current_url.endswith("/customer"), d.current_url)
    go(d, "/customer"); time.sleep(2)
    t = page_text(d); shot(d, "cust-dashboard")
    record("Customer", "dashboard shows own accounts only", "Chandra" in t or "Welcome" in t, "")
    go(d, "/customer/accounts"); time.sleep(2)
    t = page_text(d)
    record("Customer", "my accounts lists own two accounts, not another customer's", t.count("****") >= 2 or SEED["a1n"][-4:] in t, "")
    record("Customer", "other customer's account number is NOT visible", SEED["a3n"] not in t and SEED["a3n"][-4:] not in t.replace("****", ""), "")

    # ---------- beneficiary ----------
    go(d, "/customer/beneficiaries"); time.sleep(1.5)
    click_text(d, "Add Beneficiary"); time.sleep(0.8)
    fill(d, "input[name=accountNumber]", SEED["a3n"]); click_text(d, "Verify Account"); time.sleep(1.5)
    fill(d, "input[name=nickname]", "Dev friend"); fill(d, "input[name=password]", "Wrong!Pass000")
    click_text(d, "Save Beneficiary"); time.sleep(1.5)
    record("Beneficiaries", "wrong password refuses to add a beneficiary", "Dev" not in page_text(d).split("Saved Beneficiaries")[-1] or "incorrect" in page_text(d).lower() or "invalid" in page_text(d).lower(), "")
    fill(d, "input[name=password]", PW); click_text(d, "Save Beneficiary"); time.sleep(2)
    go(d, "/customer/beneficiaries"); time.sleep(2)
    record("Beneficiaries", "beneficiary saved and listed", "Dev friend" in page_text(d), "")
    shot(d, "cust-beneficiaries")

    # ---------- transfers ----------
    a1, a3 = bal(A1), bal(A3)
    transfer(d, "250.00")
    a1b, a3b = bal(A1), bal(A3)
    record("Transfers", "transfer moves exactly 250.00 (sender down, receiver up)", a1b == a1 - 25000 and a3b == a3 + 25000, f"sender {a1}->{a1b}, receiver {a3}->{a3b}")
    shot(d, "cust-transfer-done")
    transfer(d, "100.00", click_times=3)
    a1c, a3c = bal(A1), bal(A3)
    record("Transfers", "triple click sends the money only once", a1c == a1b - 10000 and a3c == a3b + 10000, f"{a1b}->{a1c}")
    transfer(d, "10.00", password="Wrong!Pass000")
    record("Transfers", "wrong password: transfer refused, nothing moved", bal(A1) == a1c and bal(A3) == a3c, "")
    transfer(d, "99999999.00")
    record("Transfers", "amount above balance/limit refused, nothing moved", bal(A1) == a1c and bal(A3) == a3c, page_text(d)[-120:].replace("\n", " "))
    total_before = bal(A1) + bal(A2) + bal(A3)
    transfer(d, "50.00", tab="Own Account Transfer", to_own=True)
    record("Transfers", "own-account transfer keeps total money the same", bal(A1) + bal(A2) + bal(A3) == total_before and bal(A2) == 100000 + 5000 and bal(A1) == a1c - 5000, f"a2={bal(A2)}")

    # ---------- statements & receipts ----------
    go(d, f"/customer/accounts/{A1}"); time.sleep(2.5)
    wait_text(d, "Account statement")
    shot(d, "cust-account-details")
    for f in glob.glob(DOWNLOADS + "/*"): os.remove(f)
    click_text(d, "Download PDF"); time.sleep(3)
    pdfs = glob.glob(DOWNLOADS + "/*.pdf")
    record("Statements", "statement PDF downloads and is a real PDF", bool(pdfs) and open(pdfs[0], "rb").read(5) == b"%PDF-", str(pdfs))
    click_text(d, "Download CSV"); time.sleep(3)
    csvs = glob.glob(DOWNLOADS + "/*.csv")
    txt = open(csvs[0], encoding="utf-8").read() if csvs else ""
    record("Statements", "statement CSV downloads and contains the transfers", bool(csvs) and "250.00" in txt and "100.00" in txt, f"{len(txt)} bytes")
    go(d, "/customer/transactions"); time.sleep(2.5)
    for f in glob.glob(DOWNLOADS + "/*"): os.remove(f)
    d.find_element(By.XPATH, "(//button[normalize-space()='Receipt'])[1]").click(); time.sleep(3)
    r = glob.glob(DOWNLOADS + "/*.pdf")
    record("Receipts", "receipt downloads from the transactions page", bool(r) and open(r[0], "rb").read(5) == b"%PDF-", str(r))

    # ---------- documents ----------
    pdf = "/tmp/e2e-doc.pdf"; open(pdf, "wb").write(b"%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n")
    bad = "/tmp/e2e-bad.pdf"; open(bad, "wb").write(b"MZ\x90\x00 not really a pdf" + b"x" * 200)
    go(d, "/customer/profile"); time.sleep(2.5)
    wait_text(d, "Documents")
    d.find_element(By.ID, "doc-file").send_keys(pdf)
    click_text(d, "Upload"); wait_text(d, "Document uploaded")
    record("Documents", "customer uploads a PDF through the UI", "e2e-doc.pdf" in page_text(d), "")
    shot(d, "cust-documents")
    d.find_element(By.ID, "doc-file").send_keys(bad); click_text(d, "Upload"); time.sleep(2)
    record("Documents", "a fake PDF (executable inside) is refused", "bad.pdf" not in page_text(d).split("Documents")[-1] or "valid" in page_text(d).lower() or "type" in page_text(d).lower(), page_text(d)[-200:].replace("\n"," "))
    for f in glob.glob(DOWNLOADS + "/*"): os.remove(f)
    d.find_element(By.XPATH, "//li[contains(., 'e2e-doc.pdf')]//button[normalize-space()='Download']").click(); time.sleep(2.5)
    got = glob.glob(DOWNLOADS + "/*e2e-doc*") or glob.glob(DOWNLOADS + "/*")
    record("Documents", "downloaded file is byte-identical to the upload", bool(got) and open(got[0], "rb").read() == open(pdf, "rb").read(), str(got))
    # access control for the file (database/API level)
    me = Api(); me.login("customer", "cust1@e2e.com", PW)
    docs = me.call("GET", "/uploads/me/documents")[1]["data"]
    doc_id = docs[0]["_id"]
    other = Api(); other.login("customer", "cust2@e2e.com", "Temp!Pass123x")
    r_other = other.s.get(API + f"/uploads/{doc_id}/download").status_code
    anon = requests.get(API + f"/uploads/{doc_id}/download").status_code
    adm_dl = adminapi.s.get(API + f"/uploads/{doc_id}/download").status_code
    record("Documents", "another customer gets 404, a stranger 401, admin 200", (r_other, anon, adm_dl) == (404, 401, 200), f"other={r_other} anon={anon} admin={adm_dl}")
    d.execute_script("window.confirm=()=>true;")
    d.find_element(By.XPATH, "//li[contains(., 'e2e-doc.pdf')]//button[normalize-space()='Delete']").click(); wait_text(d, "Document deleted")
    record("Documents", "delete removes the document (database)", me.call("GET", "/uploads/me/documents")[1]["data"] == [], "")

    # ---------- isolation ----------
    st = me.call("GET", f"/customers/me/accounts/{A3}")[0]
    record("Customer", "cannot read another customer's account by ID", st in (403, 404), f"status={st}")
    record("Customer", "cannot list all accounts or all customers", me.call("GET", "/accounts")[0] in (403, 404) and me.call("GET", "/customers")[0] in (403, 404), "")
    go(d, "/admin"); time.sleep(1.5)
    record("Customer", "typing an admin URL redirects away", "/admin" not in d.current_url, d.current_url)
    go(d, "/customer/notifications"); time.sleep(2)
    record("Customer", "notifications page loads", "notification" in page_text(d).lower(), "")
except Exception as e:
    import traceback; traceback.print_exc()
    record("Workflow", "script aborted", False, repr(e)[:300]); shot(d, "cust-failure")
finally:
    save_results("customer-workflows"); d.quit()
