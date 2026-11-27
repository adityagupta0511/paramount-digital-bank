"""Password reset by email link, contact enquiries, account applications and branding, through the real UI."""
from lib import *
import re, glob
from selenium.webdriver.support.ui import Select

adminapi = Api(); assert adminapi.login("admin", "admin@e2e.com", "Adm1n!Pass99") == 200
NEWPW = "Reset!Pass2468q"

def server_log_links():
    return re.findall(r"reset-password\?token=([a-f0-9]+)", open("/tmp/server.log").read())

pub, adm, emp, cust = driver(), driver(), driver(), driver()
try:
    # ---------- forgot / reset password ----------
    go(pub, "/forgot-password")
    fill(pub, "#email", "cust2@e2e.com"); click_text(pub, "Send Reset Instructions"); time.sleep(2.5)
    shown = page_text(pub)
    go(pub, "/forgot-password"); fill(pub, "#email", "nobody@e2e.com"); click_text(pub, "Send Reset Instructions"); time.sleep(2.5)
    shown2 = page_text(pub)
    record("Password reset", "known and unknown email show the same message (no account guessing)", shown.strip()[-150:] == shown2.strip()[-150:], "")
    links = server_log_links()
    record("Password reset", "reset link was produced for the known email", len(links) == 1, f"links={len(links)}")
    go(pub, "/reset-password"); time.sleep(1.2)
    record("Password reset", "reset page without a token explains the problem", "missing its token" in page_text(pub), "")
    go(pub, f"/reset-password?token={links[0]}")
    fill(pub, "#new-password", "short"); fill(pub, "#confirm-password", "short"); click_text(pub, "Change password", "button"); time.sleep(0.8)
    record("Password reset", "weak password refused in the UI", "must be" in page_text(pub).lower(), "")
    fill(pub, "#new-password", NEWPW); fill(pub, "#confirm-password", NEWPW + "x"); click_text(pub, "Change password", "button"); time.sleep(0.8)
    record("Password reset", "mismatching passwords refused", "do not match" in page_text(pub).lower(), "")
    fill(pub, "#confirm-password", NEWPW); click_text(pub, "Change password", "button"); wait_text(pub, "Your password has been changed")
    record("Password reset", "password reset through the emailed link", True, "")
    shot(pub, "reset-password-done")
    ok_new = Api().login("customer", "cust2@e2e.com", NEWPW) == 200
    ok_old = Api().login("customer", "cust2@e2e.com", "Temp!Pass123x") == 401
    record("Password reset", "new password works, old one stops working (database)", ok_new and ok_old, f"new={ok_new} old_rejected={ok_old}")
    go(pub, f"/reset-password?token={links[0]}"); fill(pub, "#new-password", "Another!Pass135w"); fill(pub, "#confirm-password", "Another!Pass135w")
    click_text(pub, "Change password", "button"); time.sleep(1.5)
    record("Password reset", "the same link cannot be used twice", "expired" in page_text(pub).lower() or "invalid" in page_text(pub).lower(), page_text(pub)[-160:].replace("\n", " "))

    # ---------- contact enquiry ----------
    go(pub, "/contact")
    fill(pub, "#contact-name", "Visitor One"); fill(pub, "#contact-email", "visitor@example.com"); fill(pub, "#contact-phone", "+919811122233")
    fill(pub, "#contact-subject", "Question about savings"); fill(pub, "#contact-message", "What is the minimum balance for a savings account?")
    click_text(pub, "Submit Enquiry"); time.sleep(2.5)
    record("Enquiries", "website contact form submits", "success" in page_text(pub).lower() or "submitted" in page_text(pub).lower() or "thank" in page_text(pub).lower(), page_text(pub)[-140:].replace("\n", " "))
    login(adm, "admin", "admin@e2e.com", "Adm1n!Pass99")
    go(adm, "/admin/enquiries"); wait_text(adm, "Question about savings")
    record("Enquiries", "admin sees the new enquiry in the UI", True, "")
    Select(adm.find_element(By.CSS_SELECTOR, "select[aria-label^='Assign']")).select_by_visible_text("Esha Employee"); wait_text(adm, "Enquiry assigned")
    st, j = adminapi.call("GET", "/admin/contact-enquiries")
    q = [x for x in j["data"] if x["subject"] == "Question about savings"][0]
    record("Enquiries", "assignment saved (database)", str((q.get("assignedEmployee") or {}).get("_id") or q.get("assignedEmployee")) == SEED["emp"], "")
    login(emp, "employee", "emp@e2e.com", "Emp!NewPass456y")
    go(emp, "/employee/enquiries"); wait_text(emp, "Question about savings")
    record("Enquiries", "assigned employee sees it", True, "")
    Select(emp.find_element(By.CSS_SELECTOR, "select[aria-label^='Status of']")).select_by_visible_text("resolved"); wait_text(emp, "Status updated")
    st, j = adminapi.call("GET", "/admin/contact-enquiries")
    record("Enquiries", "employee status change saved (database)", [x for x in j["data"] if x["subject"] == "Question about savings"][0]["status"] == "resolved", "")
    other = Api(); other.login("employee", "emp@e2e.com", "Emp!NewPass456y")
    record("Enquiries", "employee cannot use the admin enquiry endpoint", other.call("GET", "/admin/contact-enquiries")[0] == 403, "")

    # ---------- account application ----------
    go(pub, "/open-account"); time.sleep(1.5)
    fill(pub, "input[name=fullName]", "Newcomer Applicant"); fill(pub, "input[name=email]", "newcomer@example.com"); fill(pub, "input[name=phone]", "+919811100011")
    pub.execute_script("const e=document.querySelector('input[name=dateOfBirth]');const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(e,'1995-04-20');e.dispatchEvent(new Event('input',{bubbles:true}));")
    fill(pub, "input[name=preferredBranch]", "Prayagraj")
    for k, v in (("line1", "12 Civil Lines"), ("city", "Prayagraj"), ("state", "Uttar Pradesh"), ("postalCode", "211001"), ("country", "India")):
        fill(pub, f"input[name='address.{k}']", v)
    pub.find_element(By.CSS_SELECTOR, "input[type=checkbox]").click()
    click_text(pub, "Submit Application"); time.sleep(2.5)
    shot(pub, "open-account-submitted")
    st, j = adminapi.call("GET", "/admin/account-applications")
    mine = [a for a in j["data"] if a["email"] == "newcomer@example.com"]
    record("Applications", "public application is saved (database)", len(mine) == 1, f"count={len(mine)}")
    go(adm, "/admin/account-applications"); wait_text(adm, "Newcomer Applicant")
    shot(adm, "admin-applications")
    record("Applications", "admin sees the application in the UI", True, "")

    # ---------- branding ----------
    from PIL import Image
    Image.new("RGB", (64, 64), (200, 120, 0)).save("/tmp/e2e-logo.png")
    go(adm, "/admin/branding"); time.sleep(2)
    adm.find_element(By.CSS_SELECTOR, "input[aria-label='Upload logo']").send_keys("/tmp/e2e-logo.png"); wait_text(adm, "Logo uploaded")
    fill(adm, "#b-tagline", "Trust, every day."); fill(adm, "#b-contactEmail", "help@paramount.example")
    click_text(adm, "Save branding"); wait_text(adm, "Branding saved")
    pubj = requests.get(API + "/branding").json()["data"]
    b = pubj.get("branding", pubj)
    record("Branding", "details saved and public (database)", b.get("tagline") == "Trust, every day." and b.get("contactEmail") == "help@paramount.example", str(b)[:100])
    logo = requests.get(API + "/branding/logo")
    record("Branding", "logo is served publicly as an image", logo.status_code == 200 and logo.content[:4] == b"\x89PNG", f"{logo.status_code} {logo.headers.get('content-type')}")
    exe = "/tmp/e2e-evil.png"; open(exe, "wb").write(b"MZ\x90\x00" + b"0" * 100)
    adm.find_element(By.CSS_SELECTOR, "input[aria-label='Upload logo']").send_keys(exe); time.sleep(2)
    record("Branding", "a fake image is refused as a logo", requests.get(API + "/branding/logo").content[:4] == b"\x89PNG", "")
    cust_api = Api(); cust_api.login("customer", "cust1@e2e.com", "Cust!NewPass789z")
    st = cust_api.s.post(API + "/uploads/branding/logo", headers={"X-CSRF-Token": (cust_api._csrf(), cust_api.csrf)[1]}, files={"file": ("l.png", open("/tmp/e2e-logo.png", "rb"), "image/png")}).status_code
    record("Branding", "a customer cannot upload the bank logo", st == 403, f"status={st}")
except Exception as e:
    import traceback; traceback.print_exc()
    record("Workflow", "script aborted", False, repr(e)[:300])
    for n, dr in (("pub", pub), ("adm", adm), ("emp", emp)): shot(dr, "misc-failure-" + n)
finally:
    save_results("misc-workflows")
    for dr in (pub, adm, emp, cust): dr.quit()
