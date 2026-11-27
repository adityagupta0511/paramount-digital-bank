"""Admin create / edit / deactivate through the real forms, checking the DATABASE through the API."""
from lib_ui import *

api = Api(); assert api.login("admin", "admin@e2e.com", "Adm1n!Pass99") == 200
d = driver()

def row_with(text):
    def find(x):
        rows = [r for r in x.find_elements(By.XPATH, "//tbody/tr") if text in r.text]
        return rows[0] if rows else False
    return wait(d).until(find)
def act(row, label):
    row.find_element(By.CSS_SELECTOR, f"button[title='{label}'],button[aria-label='{label}']").click()
def save(label_words=("Register", "Create", "Save", "Update", "Add")):
    # words are tried in priority order and the LAST matching visible submit button wins
    # (the modal is rendered after the page, so its button is last; the page's own "Add ..." button is not)
    ok = d.execute_script("""for (const w of arguments[0]) {
        const m=[...document.querySelectorAll('button[type=submit]')].filter(x=>x.offsetParent&&x.textContent.includes(w));
        if (m.length) { m[m.length-1].click(); return true; }
      } return false;""", list(label_words))
    if not ok: raise Exception("no submit button")

try:
    login(d, "admin", "admin@e2e.com", "Adm1n!Pass99")

    # ---------- Branches ----------
    go(d, "/admin/branches"); click_text(d, "Add Branch")
    save(); time.sleep(1)
    record("Branches", "empty form is refused", "required" in page_text(d).lower() or "enter" in page_text(d).lower() or "invalid" in page_text(d).lower(), "")
    fill(d, "input[name=name]", "Allahabad Civil Lines"); fill(d, "input[name=code]", "ALD002")
    fill(d, "input[name=phone]", "+919876511111"); fill(d, "input[name=email]", "ald@paramount.example")
    for k, v in (("line1", "5 Civil Lines"), ("city", "Prayagraj"), ("state", "Uttar Pradesh"), ("postalCode", "211001"), ("country", "India")):
        fill(d, f"input[name='address.{k}']", v)
    save(); time.sleep(2)
    st, j = api.call("GET", "/branches?search=ALD002")
    br = [b for b in j["data"] if b["code"] == "ALD002"]
    record("Branches", "create saves to the database", len(br) == 1, str(len(br)))
    shot(d, "crud-branch-created")
    go(d, "/admin/branches"); click_text(d, "Add Branch")
    fill(d, "input[name=name]", "Duplicate"); fill(d, "input[name=code]", "ALD002"); fill(d, "input[name=phone]", "+919876522222"); fill(d, "input[name=email]", "dup@paramount.example")
    for k, v in (("line1", "x street"), ("city", "Prayagraj"), ("state", "UP"), ("postalCode", "211001"), ("country", "India")): fill(d, f"input[name='address.{k}']", v)
    save(); time.sleep(2)
    st, j = api.call("GET", "/branches?search=ALD002")
    record("Branches", "duplicate branch code is refused", len([b for b in j["data"] if b["code"] == "ALD002"]) == 1, "")
    go(d, "/admin/branches"); row = row_with("ALD002"); act(row, "Edit branch")
    fill(d, "input[name=name]", "Allahabad Civil Lines (renamed)"); save(); time.sleep(2)
    st, j = api.call("GET", "/branches?search=ALD002")
    record("Branches", "edit saves to the database", j["data"][0]["name"].endswith("(renamed)"), j["data"][0]["name"])
    go(d, "/admin/branches"); row = row_with("ALD002"); act(row, "Deactivate branch"); time.sleep(1)
    try: d.switch_to.alert.accept()
    except Exception: 
        for b in d.find_elements(By.TAG_NAME, "button"):
            if b.is_displayed() and b.text.strip() in ("Deactivate", "Confirm", "Yes", "Yes, Deactivate"): b.click(); break
    time.sleep(2)
    st, j = api.call("GET", "/branches?search=ALD002")
    record("Branches", "deactivate saves to the database", j["data"][0]["status"] != "active", str(j["data"][0]["status"]))

    # ---------- Currencies ----------
    go(d, "/admin/currencies"); click_text(d, "Add Currency")
    fill(d, "input[name=code]", "EUR"); fill(d, "input[name=name]", "Euro"); fill(d, "input[name=symbol]", "€")
    fill(d, "input[name=exchangeRate]", "0.0110"); fill(d, "input[name=rateSource]", "Manual")
    save(); time.sleep(2)
    st, j = api.call("GET", "/currencies")
    eur = [c for c in j["data"] if c["code"] == "EUR"]
    record("Currencies", "create saves to the database", len(eur) == 1, str(eur[:1])[:90])
    go(d, "/admin/currencies"); click_text(d, "Add Currency")
    fill(d, "input[name=code]", "EUR"); fill(d, "input[name=name]", "Euro again"); fill(d, "input[name=symbol]", "€"); save(); time.sleep(2)
    st, j = api.call("GET", "/currencies")
    record("Currencies", "duplicate currency code is refused", len([c for c in j["data"] if c["code"] == "EUR"]) == 1, "")
    go(d, "/admin/currencies"); row = row_with("EUR"); act(row, "Edit currency"); fill(d, "input[name=name]", "Euro (EU)"); save(); time.sleep(2)
    st, j = api.call("GET", "/currencies")
    record("Currencies", "edit saves to the database", [c for c in j["data"] if c["code"] == "EUR"][0]["name"] == "Euro (EU)", "")

    # ---------- Employees ----------
    go(d, "/admin/employees"); click_text(d, "Add Employee")
    fill(d, "input[name=fullName]", "Farah Officer"); fill(d, "input[name=email]", "farah@e2e.com"); fill(d, "input[name=phone]", "+919876533333")
    set_value(d, "input[name=dateOfBirth]", "1991-02-03"); fill(d, "input[name=designation]", "Branch Officer"); fill(d, "input[name=username]", "farah01")
    fill(d, "input[name=password]", "Temp!Pass123x"); pick_first(d, "select[name=branch]")
    save(); time.sleep(2)
    st, j = api.call("GET", "/employees?search=farah")
    fe = [e for e in j["data"] if e["email"] == "farah@e2e.com"]
    record("Employees", "create saves to the database", len(fe) == 1, "")
    shot(d, "crud-employee-created")
    record("Employees", "new employee can log in with the temporary password", Api().login("employee", "farah@e2e.com", "Temp!Pass123x") == 200, "")
    go(d, "/admin/employees"); click_text(d, "Add Employee")
    fill(d, "input[name=fullName]", "Dup Farah"); fill(d, "input[name=email]", "farah@e2e.com"); fill(d, "input[name=phone]", "+919876544444")
    set_value(d, "input[name=dateOfBirth]", "1991-02-03"); fill(d, "input[name=designation]", "X"); fill(d, "input[name=password]", "Temp!Pass123x"); pick_first(d, "select[name=branch]")
    save(); time.sleep(2)
    st, j = api.call("GET", "/employees?search=farah")
    record("Employees", "duplicate email is refused", len([e for e in j["data"] if e["email"] == "farah@e2e.com"]) == 1, "")
    go(d, "/admin/employees"); row = row_with("Farah"); act(row, "Edit employee"); fill(d, "input[name=designation]", "Senior Officer"); save(); time.sleep(2)
    st, j = api.call("GET", "/employees?search=farah")
    record("Employees", "edit saves to the database", [e for e in j["data"] if e["email"] == "farah@e2e.com"][0]["designation"] == "Senior Officer", "")
    go(d, "/admin/employees"); row = row_with("Farah"); act(row, "Deactivate"); time.sleep(1)
    try: d.switch_to.alert.accept()
    except Exception:
        for b in d.find_elements(By.TAG_NAME, "button"):
            if b.is_displayed() and b.text.strip() in ("Deactivate", "Confirm", "Yes", "Yes, Deactivate"): b.click(); break
    time.sleep(2)
    st = Api().login("employee", "farah@e2e.com", "Temp!Pass123x")
    record("Employees", "deactivated employee can no longer log in", st in (401, 403), f"status={st}")

    # ---------- Customers ----------
    go(d, "/admin/customers"); click_text(d, "Add Customer")
    fill(d, "input[name=fullName]", "Gita Newcustomer"); fill(d, "input[name=email]", "gita@e2e.com"); fill(d, "input[name=phone]", "+919876555555")
    set_value(d, "input[name=dateOfBirth]", "1993-07-08")
    for k, v in (("line1", "9 Lane"), ("city", "Prayagraj"), ("state", "UP"), ("postalCode", "211002"), ("country", "India")): fill(d, f"input[name='address.{k}']", v)
    pick_first(d, "select[name=branch]"); fill(d, "input[name=username]", "gita123"); fill(d, "input[name=password]", "Temp!Pass123x")
    save(); time.sleep(2.5)
    st, j = api.call("GET", "/customers?search=gita")
    gc = [c for c in j["data"] if c["email"] == "gita@e2e.com"]
    record("Customers", "create saves to the database", len(gc) == 1, "")
    shot(d, "crud-customer-created")
    record("Customers", "new customer can log in with the temporary password", Api().login("customer", "gita@e2e.com", "Temp!Pass123x") == 200, "")
    go(d, "/admin/customers"); click_text(d, "Add Customer")
    fill(d, "input[name=fullName]", "Gita Dup"); fill(d, "input[name=email]", "gita@e2e.com"); fill(d, "input[name=phone]", "+919876566666"); set_value(d, "input[name=dateOfBirth]", "1993-07-08")
    pick_first(d, "select[name=branch]"); fill(d, "input[name=password]", "Temp!Pass123x"); save(); time.sleep(2)
    st, j = api.call("GET", "/customers?search=gita")
    record("Customers", "duplicate email is refused", len([c for c in j["data"] if c["email"] == "gita@e2e.com"]) == 1, "")
    # customer search
    go(d, "/admin/customers"); fill(d, "input[placeholder^='Search name']", "Chandra"); click_text(d, "Search"); time.sleep(2)
    t = page_text(d)
    record("Customers", "search filters the list", "Chandra" in t and "Dev Customer" not in t, "")
except Exception as e:
    import traceback; traceback.print_exc()
    record("Workflow", "script aborted", False, repr(e)[:300]); shot(d, "crud-failure")
finally:
    save_results("admin-crud"); d.quit()
