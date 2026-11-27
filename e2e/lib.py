"""Helpers for the browser (Selenium + headless Firefox) end-to-end tests.
Needs: the API on :8080, the client on :5173 (see e2e/README.md)."""
import os, re, time, json, urllib.request
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

BASE = os.environ.get("E2E_CLIENT", "http://localhost:5173")
API = os.environ.get("E2E_API", "http://localhost:8080/api")
SHOTS = os.path.join(os.path.dirname(__file__), "shots")
FIREFOX = os.environ.get("FIREFOX_BIN", "/tmp/mamba/envs/ff/bin/firefox")
GECKO = os.environ.get("GECKODRIVER_BIN", "/tmp/mamba/envs/ff/bin/geckodriver")
DOWNLOADS = os.environ.get("E2E_DOWNLOADS", "/tmp/e2e-downloads")
RESULTS = []

def driver(width=1366, height=900):
    os.makedirs(DOWNLOADS, exist_ok=True)
    o = Options()
    o.binary_location = FIREFOX
    o.add_argument("-headless")
    o.set_preference("browser.download.folderList", 2)
    o.set_preference("browser.download.dir", DOWNLOADS)
    o.set_preference("browser.helperApps.neverAsk.saveToDisk", "application/pdf,text/csv,application/octet-stream")
    o.set_preference("pdfjs.disabled", True)
    d = webdriver.Firefox(options=o, service=Service(GECKO))
    d.set_window_size(width, height)
    return d

def wait(d, t=20):
    return WebDriverWait(d, t)

def go(d, path):
    d.get(BASE + path)
    WebDriverWait(d, 30).until(lambda x: x.execute_script("return document.readyState") == "complete")
    d.execute_script("window.__errs=[];window.addEventListener('error',e=>window.__errs.push(String(e.message)));window.addEventListener('unhandledrejection',e=>window.__errs.push('unhandled: '+String(e.reason)));")

def page_text(d):
    return d.find_element(By.TAG_NAME, "body").text

def shot(d, name):
    d.save_screenshot(os.path.join(SHOTS, name + ".png"))

def js_errors(d):
    try:
        return d.execute_script("return window.__errs||[]")
    except Exception:
        return []

def fill(d, selector, value):
    el = wait(d).until(EC.visibility_of_element_located((By.CSS_SELECTOR, selector)))
    el.clear(); el.send_keys(value); return el

def click_text(d, text, tag="button", t=10):
    xp = f"//{tag}[normalize-space(.)='{text}' or contains(normalize-space(.), '{text}')]"
    el = wait(d, t).until(EC.element_to_be_clickable((By.XPATH, xp)))
    el.click(); return el

def wait_text(d, text, t=10):
    wait(d, t).until(lambda x: text.lower() in page_text(x).lower())

def login(d, role, email, password):
    go(d, f"/login/{role}")
    fill(d, "input[type=email], input[name=email], input[name=identifier], input[type=text]", email)
    fill(d, "input[type=password]", password)
    d.find_element(By.CSS_SELECTOR, "button[type=submit]").click()
    wait(d, 15).until(lambda x: f"/{role}" in x.current_url and "/login" not in x.current_url)

def logout_clear(d):
    d.delete_all_cookies()
    try: d.execute_script("localStorage.clear();sessionStorage.clear();")
    except Exception: pass

def record(area, name, ok, detail=""):
    RESULTS.append({"area": area, "test": name, "ok": bool(ok), "detail": detail})
    print(("PASS" if ok else "FAIL"), "|", area, "|", name, "|", detail, flush=True)

def api_call(method, path, body=None, cookies=None, csrf=None, headers=None):
    req = urllib.request.Request(API + path, method=method)
    req.add_header("Content-Type", "application/json")
    if cookies: req.add_header("Cookie", cookies)
    if csrf: req.add_header("X-CSRF-Token", csrf)
    for k, v in (headers or {}).items(): req.add_header(k, v)
    data = json.dumps(body).encode() if body is not None else None
    try:
        with urllib.request.urlopen(req, data) as r:
            return r.status, json.loads(r.read() or b"{}"), r.headers
    except urllib.error.HTTPError as e:
        raw = e.read()
        try: return e.code, json.loads(raw), e.headers
        except Exception: return e.code, {}, e.headers

def save_results(name):
    with open(os.path.join(os.path.dirname(__file__), f"results-{name}.json"), "w") as f:
        json.dump(RESULTS, f, indent=2)

import requests
class Api:
    """Tiny API client (cookie + CSRF) used to check the DATABASE state behind what the browser did."""
    def __init__(self):
        self.s = requests.Session(); self.csrf = None
    def _csrf(self):
        r = self.s.get(API + "/auth/csrf"); self.csrf = r.json()["data"]["csrfToken"]
    def call(self, method, path, body=None, headers=None):
        if not self.csrf: self._csrf()
        h = {"X-CSRF-Token": self.csrf, **(headers or {})}
        r = self.s.request(method, API + path, json=body, headers=h)
        try: j = r.json()
        except Exception: j = {}
        return r.status_code, j
    def login(self, role, ident, pw):
        st, j = self.call("POST", "/auth/login", {"identifier": ident, "password": pw, "role": role})
        self.csrf = None
        return st

SEED = json.load(open("/tmp/seed.json")) if os.path.exists("/tmp/seed.json") else {}
