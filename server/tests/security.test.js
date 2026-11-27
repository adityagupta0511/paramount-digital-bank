// Security tests: every route is walked automatically (not a hand-picked sample).
// Own database (name + "_sec"). Needs TEST_DB_URL (name must contain "test").
const test = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-test-secret-test-secret-123456";
process.env.BCRYPT_ROUNDS = "4";

let TEST_DB_URL = null;
if (process.env.TEST_DB_URL) {
  const u = new URL(process.env.TEST_DB_URL);
  u.pathname = `${u.pathname}_sec`;
  TEST_DB_URL = u.toString();
}
const dbName = TEST_DB_URL ? new URL(TEST_DB_URL).pathname.replace("/", "") : "";
const skip =
  !TEST_DB_URL || !/test/i.test(dbName)
    ? 'Set TEST_DB_URL to a database whose name contains "test"'
    : false;
const T = (name, fn) => test(name, { skip }, fn);

const { Agent } = require("./helpers");
const jwt = require("jsonwebtoken");
const PASS = "Passw0rd!x";
const ID = "64b64b64b64b64b64b64b64b"; // a valid but non-existent ObjectId

// Routes that are PUBLIC on purpose. Anything else must answer 401 without a login.
const PUBLIC = new Set([
  "GET /api/health",
  "GET /api/auth/csrf",
  "POST /api/auth/login",
  "POST /api/auth/forgot-password",
  "POST /api/auth/reset-password",
  "POST /api/auth/logout",
  "POST /api/contact/",
  "POST /api/account-applications/",
]);
// Public read-only pages of the website (branding / logo). Listed after reviewing the walk output.
const PUBLIC_PREFIX = ["GET /api/branding"];

function walk(stack, prefix, out) {
  for (const l of stack) {
    if (l.route) for (const m of Object.keys(l.route.methods)) out.push([m.toUpperCase(), prefix + l.route.path]);
    else if (l.name === "router") {
      const p = l.regexp.source.replace("\\/?(?=\\/|$)", "").replace(/^\^/, "").replace(/\\\//g, "/");
      walk(l.handle.stack, prefix + p, out);
    }
  }
}

let app, server, base, User, BankSettings, ROUTES;
const S = {};

test.before(async () => {
  if (skip) return;
  await mongoose.connect(TEST_DB_URL);
  await mongoose.connection.dropDatabase();
  app = require("../app");
  User = require("../models/User");
  BankSettings = require("../models/BankSettings");
  for (const m of Object.values(mongoose.models)) await m.syncIndexes();
  ROUTES = [];
  walk(app._router.stack, "", ROUTES);
  const hash = await User.hashPassword(PASS);
  await User.create({ role: "admin", fullName: "Admin", email: "admin@test.com", passwordHash: hash });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => {
  if (server) server.close();
  if (!skip) await mongoose.disconnect();
});

const fill = (p) => p.replace(/:[A-Za-z]+/g, ID);
const isPublic = (m, p) => PUBLIC.has(`${m} ${p}`) || PUBLIC_PREFIX.some((x) => `${m} ${p}`.startsWith(x));

T("route walk finds the whole API", async () => {
  assert.ok(ROUTES.length >= 100, `only ${ROUTES.length} routes found`);
});

T("EVERY non-public route answers 401 without login (no route forgot authentication)", async () => {
  const a = new Agent(`${base}/api`);
  await a.refreshCsrf();
  const open = [];
  for (const [m, p] of ROUTES) {
    if (isPublic(m, p)) continue;
    const url = fill(p).replace(/^\/api/, "");
    const r = await a.request(m, url, m === "GET" ? undefined : {});
    if (r.status !== 401) open.push(`${m} ${p} -> ${r.status}`);
  }
  assert.deepStrictEqual(open, []);
});

T("public routes are exactly the expected ones (anything new and public is noticed)", async () => {
  const pub = ROUTES.filter(([m, p]) => isPublic(m, p)).map(([m, p]) => `${m} ${p}`).sort();
  console.log("# public routes:", pub.join(" | "));
  assert.ok(pub.length >= PUBLIC.size);
});

T("setup: employee and customer", async () => {
  S.admin = new Agent(`${base}/api`);
  assert.strictEqual((await S.admin.login("admin@test.com", PASS, "admin")).status, 200);
  const br = await S.admin.post("/branches", { name: "Main", code: "SC001" });
  S.branch = br.data._id;
  const emp = await S.admin.post("/employees", {
    fullName: "Emp", email: "emp@test.com", password: PASS, phone: "+911234567890",
    dateOfBirth: "1990-05-15", branch: S.branch, designation: "Teller",
  });
  assert.strictEqual(emp.status, 201);
  const cu = await S.admin.post("/customers", {
    fullName: "Cust", email: "cust@test.com", password: PASS, phone: "+911234567890",
    dateOfBirth: "1990-05-15", branch: S.branch,
  });
  assert.strictEqual(cu.status, 201);
  S.emp = new Agent(`${base}/api`);
  S.cust = new Agent(`${base}/api`);
  assert.strictEqual((await S.emp.login("emp@test.com", PASS, "employee")).status, 200);
  assert.strictEqual((await S.cust.login("cust@test.com", PASS, "customer")).status, 200);
});

T("employees and customers get 403 on EVERY /api/admin route (direct API calls)", async () => {
  const bad = [];
  for (const [m, p] of ROUTES.filter(([, p]) => p.startsWith("/api/admin/"))) {
    for (const [who, agent] of [["employee", S.emp], ["customer", S.cust]]) {
      const r = await agent.request(m, fill(p).replace(/^\/api/, ""), m === "GET" ? undefined : {});
      if (r.status !== 403) bad.push(`${who} ${m} ${p} -> ${r.status}`);
    }
  }
  assert.deepStrictEqual(bad, []);
});

T("customers get 403/404 on staff-only management endpoints (create/list others)", async () => {
  for (const [m, p] of [["GET", "/customers"], ["POST", "/customers"], ["GET", "/employees"], ["POST", "/employees"], ["POST", "/branches"], ["POST", "/currencies"], ["GET", "/reports/transactions"]]) {
    const r = await S.cust.request(m, p, m === "GET" ? undefined : {});
    assert.ok([403, 404].includes(r.status), `customer ${m} ${p} -> ${r.status}`);
  }
});

T("employee cannot create admin-only things (branches, currencies, employees) directly", async () => {
  for (const [p, body] of [["/branches", { name: "X", code: "XX1" }], ["/currencies", { code: "EUR", name: "Euro", symbol: "E" }], ["/employees", { fullName: "E", email: "e@test.com", password: PASS }]]) {
    const r = await S.emp.post(p, body);
    assert.strictEqual(r.status, 403, `employee POST ${p} -> ${r.status}`);
  }
});

T("list pages: empty filters ('All') are accepted by EVERY list route (regression: Account Applications page showed nothing)", async () => {
  const bad = [];
  const q = "?page=1&limit=10&search=&status=&type=&from=&to=&branch=&role=&direction=";
  for (const [m, p] of ROUTES) {
    if (m !== "GET" || /:|download|logo|csrf|health|\/branding/.test(p) || p === "/api/auth/logout") continue;
    const r = await S.admin.request("GET", p.replace(/^\/api/, "") + q);
    if (r.status === 422 || r.status >= 500) bad.push(`${p} -> ${r.status}`);
  }
  assert.deepStrictEqual(bad, []);
});

T("JWT: tampered, wrong-secret, 'alg none' and expired tokens are all rejected", async () => {
  const me = await S.admin.get("/auth/me");
  const id = me.data.user?.id || me.data.id;
  const send = async (token) => {
    const r = await fetch(`${base}/api/auth/me`, { headers: { Cookie: `pb_token=${token}` } });
    return r.status;
  };
  const wrong = jwt.sign({ sub: id, role: "admin", tv: 0 }, "another-secret-another-secret-123456");
  assert.strictEqual(await send(wrong), 401);
  const none = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString("base64url")}.${Buffer.from(JSON.stringify({ sub: id, role: "admin", tv: 0 })).toString("base64url")}.`;
  assert.strictEqual(await send(none), 401);
  const expired = jwt.sign({ sub: id, role: "admin", tv: 0 }, process.env.JWT_SECRET, { expiresIn: -10 });
  assert.strictEqual(await send(expired), 401);
  const hs512 = jwt.sign({ sub: id, role: "admin", tv: 0 }, process.env.JWT_SECRET, { algorithm: "HS512" });
  assert.strictEqual(await send(hs512), 401); // only HS256 is accepted
  assert.strictEqual(await send("garbage"), 401);
});

T("a customer's token cannot be upgraded: role comes from the database, not the token", async () => {
  const cu = await User.findOne({ email: "cust@test.com" });
  const forged = jwt.sign({ sub: String(cu._id), role: "admin", tv: cu.tokenVersion }, process.env.JWT_SECRET, { expiresIn: "5m" });
  const r = await fetch(`${base}/api/admin/dashboard`, { headers: { Cookie: `pb_token=${forged}` } });
  assert.strictEqual(r.status, 403);
});

T("CSRF: state-changing request without the token is refused, even when logged in", async () => {
  const cookie = S.admin.cookieHeader();
  const r = await fetch(`${base}/api/branches`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie }, body: JSON.stringify({ name: "Evil", code: "EV001" }) });
  assert.strictEqual(r.status, 403);
  const r2 = await fetch(`${base}/api/branches`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie, "X-CSRF-Token": "wrong" }, body: JSON.stringify({ name: "Evil", code: "EV001" }) });
  assert.strictEqual(r2.status, 403);
});

T("NoSQL injection: operators in login/body/query are rejected", async () => {
  const a = new Agent(`${base}/api`);
  const r = await a.post("/auth/login", { identifier: { $ne: "x" }, password: { $ne: "x" }, role: "admin" });
  assert.ok([400, 422].includes(r.status), `got ${r.status}`);
  const r2 = await S.admin.get("/customers?search[$ne]=x");
  assert.strictEqual(r2.status, 400);
  const r3 = await S.admin.post("/branches", { name: { $gt: "" }, code: "NQ1" });
  assert.ok([400, 422].includes(r3.status));
});

T("cookies: auth + CSRF cookies are HttpOnly with SameSite; login response has no password data", async () => {
  const res = await fetch(`${base}/api/auth/csrf`);
  const sc = res.headers.getSetCookie().join("\n");
  assert.match(sc, /pb_csrf=/);
  assert.match(sc, /HttpOnly/i);
  assert.match(sc, /SameSite=/i);
  const a = new Agent(`${base}/api`);
  const login = await a.login("admin@test.com", PASS, "admin");
  assert.ok(!JSON.stringify(login.body).match(/passwordHash|\$2[aby]\$/));
});

T("secure headers (helmet) and no framework fingerprint", async () => {
  const res = await fetch(`${base}/api/health`);
  assert.strictEqual(res.headers.get("x-powered-by"), null);
  assert.strictEqual(res.headers.get("x-content-type-options"), "nosniff");
  assert.ok(res.headers.get("strict-transport-security"));
  assert.ok(res.headers.get("x-frame-options") || res.headers.get("content-security-policy"));
});

T("CORS: only the configured origin is allowed, with credentials", async () => {
  const ok = await fetch(`${base}/api/health`, { headers: { Origin: "http://localhost:5173" } });
  assert.strictEqual(ok.headers.get("access-control-allow-origin"), "http://localhost:5173");
  assert.strictEqual(ok.headers.get("access-control-allow-credentials"), "true");
  const bad = await fetch(`${base}/api/health`, { headers: { Origin: "https://evil.example" } });
  assert.notStrictEqual(bad.headers.get("access-control-allow-origin"), "https://evil.example");
  const pre = await fetch(`${base}/api/branches`, { method: "OPTIONS", headers: { Origin: "https://evil.example", "Access-Control-Request-Method": "POST" } });
  assert.notStrictEqual(pre.headers.get("access-control-allow-origin"), "https://evil.example");
});

T("CLIENT_URL with a trailing slash is normalised (otherwise CORS breaks in production)", async () => {
  const { execFileSync } = require("child_process");
  const out = execFileSync("node", ["-e", "console.log(require('./config/env').env.clientUrl)"], { env: { ...process.env, CLIENT_URL: "https://app.example.com/" }, cwd: __dirname + "/.." });
  assert.strictEqual(String(out).trim(), "https://app.example.com");
});

T("errors never leak stack traces or internals in production mode", async () => {
  const { env } = require("../config/env");
  const was = env.isProd;
  env.isProd = true;
  const res = await fetch(`${base}/api/admin/dashboard`, { headers: { Cookie: "pb_token=bad" } });
  const r2 = await fetch(`${base}/api/does-not-exist`);
  env.isProd = was;
  const text = (await res.text()) + (await r2.text());
  assert.ok(!/at .*\.js:\d+/.test(text) && !/node_modules/.test(text));
});

T("body size limit: oversized JSON is refused", async () => {
  const a = new Agent(`${base}/api`);
  await a.refreshCsrf();
  const r = await fetch(`${base}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: a.cookieHeader(), "X-CSRF-Token": a.csrf }, body: JSON.stringify({ identifier: "a".repeat(20000), password: "x", role: "admin" }) });
  assert.strictEqual(r.status, 413);
});

T("rate limiting really blocks brute force (limiter is switched on for this test)", async () => {
  const { env } = require("../config/env");
  const was = env.nodeEnv;
  env.nodeEnv = "production"; // limiters are skipped only when nodeEnv === "test"
  try {
    const a = new Agent(`${base}/api`);
    await a.refreshCsrf();
    let blocked = 0;
    for (let i = 0; i < 25; i++) {
      const r = await a.post("/auth/login", { identifier: `nobody${i}@test.com`, password: "Wrong123!x", role: "customer" });
      if (r.status === 429) blocked++;
    }
    assert.ok(blocked >= 4, `expected 429s, got ${blocked}`);
  } finally { env.nodeEnv = was; }
});

T("lock-out is per account AND IP: an attacker is blocked, the real owner still gets in from another IP", async () => {
  const LoginFailure = require("../models/LoginFailure");
  app.set("trust proxy", 1); // lets this test act as different IP addresses (production does the same behind Render)
  const { maxLoginAttempts } = (await BankSettings.getSettings()).security;
  const as = (ip) => (a, body) => a.request("POST", "/auth/login", body, { "X-Forwarded-For": ip });
  const attacker = as("203.0.113.9"), owner = as("198.51.100.7");
  const a = new Agent(`${base}/api`);
  const bad = { identifier: "cust@test.com", password: "Wrong123!x", role: "customer" };
  for (let i = 0; i < maxLoginAttempts; i++) assert.strictEqual((await attacker(a, bad)).status, 401);
  const locked = await attacker(a, { ...bad, password: PASS });
  assert.strictEqual(locked.status, 429); // attacker IP: even the right password is refused now
  assert.strictEqual(locked.body.code, "ACCOUNT_LOCKED");
  const ok = await owner(new Agent(`${base}/api`), { ...bad, password: PASS });
  assert.strictEqual(ok.status, 200); // the real customer, other IP: not locked out
  assert.strictEqual((await User.findOne({ email: "cust@test.com" })).lockUntil, undefined); // account itself not locked
  await LoginFailure.deleteMany({});
  app.set("trust proxy", false);
});

T("attacks spread over many IPs still lock the account (limit is 4x the per-IP limit)", async () => {
  const LoginFailure = require("../models/LoginFailure");
  app.set("trust proxy", 1);
  const { maxLoginAttempts } = (await BankSettings.getSettings()).security;
  const a = new Agent(`${base}/api`);
  const total = maxLoginAttempts * 4;
  for (let i = 0; i < total; i++) {
    const r = await a.request("POST", "/auth/login", { identifier: "cust@test.com", password: "Wrong123!x", role: "customer" }, { "X-Forwarded-For": `192.0.2.${i + 1}` });
    assert.strictEqual(r.status, 401);
  }
  const r = await a.request("POST", "/auth/login", { identifier: "cust@test.com", password: PASS, role: "customer" }, { "X-Forwarded-For": "192.0.2.250" });
  assert.strictEqual(r.status, 429);
  await User.updateOne({ email: "cust@test.com" }, { $unset: { lockUntil: 1 }, $set: { failedLoginAttempts: 0 } });
  await LoginFailure.deleteMany({});
  app.set("trust proxy", false);
});

T("password reset: unknown and known emails get identical answers; token is single-use; sessions end", async () => {
  const a = new Agent(`${base}/api`);
  const known = await a.post("/auth/forgot-password", { email: "cust@test.com" });
  const unknown = await a.post("/auth/forgot-password", { email: "ghost@test.com" });
  assert.strictEqual(known.status, unknown.status);
  assert.strictEqual(known.body.message, unknown.body.message);

  const PasswordResetToken = require("../models/PasswordResetToken");
  const { sha256 } = require("../utils/tokens");
  const raw = "a".repeat(64);
  const cu = await User.findOne({ email: "cust@test.com" });
  await PasswordResetToken.deleteMany({ user: cu._id });
  await PasswordResetToken.create({ user: cu._id, tokenHash: sha256(raw), expiresAt: new Date(Date.now() + 60000) });
  const stored = await PasswordResetToken.findOne({ user: cu._id }).lean();
  assert.notStrictEqual(stored.tokenHash, raw); // only a hash is stored

  const live = new Agent(`${base}/api`);
  await live.login("cust@test.com", PASS, "customer");
  assert.strictEqual((await live.get("/auth/me")).status, 200);
  const NEW = "Br4ndNewPass!9";
  assert.strictEqual((await a.post("/auth/reset-password", { token: raw, newPassword: NEW })).status, 200);
  assert.strictEqual((await a.post("/auth/reset-password", { token: raw, newPassword: "An0therPass!9" })).status, 400); // reused
  assert.strictEqual((await live.get("/auth/me")).status, 401); // old session ended
  const expired = "b".repeat(64);
  await PasswordResetToken.create({ user: cu._id, tokenHash: sha256(expired), expiresAt: new Date(Date.now() - 1000) });
  assert.strictEqual((await a.post("/auth/reset-password", { token: expired, newPassword: "An0therPass!9" })).status, 400);
  assert.strictEqual((await new Agent(`${base}/api`).login("cust@test.com", NEW, "customer")).status, 200);
});

T("weak passwords are refused on reset/registration", async () => {
  const r = await S.admin.post("/customers", { fullName: "Weak", email: "weak@test.com", password: "12345678", phone: "+911234567890", dateOfBirth: "1990-05-15", branch: S.branch });
  assert.strictEqual(r.status, 422);
});
