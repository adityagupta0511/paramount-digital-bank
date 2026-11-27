// These tests need NO database. They check security rules that run before any DB call.
process.env.JWT_SECRET = "test-secret-test-secret-test-secret-123456";
process.env.NODE_ENV = "test";
const test = require("node:test");
const assert = require("node:assert");
const app = require("../app");
const { getEffectivePermissions } = require("../constants/permissions");

let server, base;
test.before(async () => {
  await new Promise((r) => {
    server = app.listen(0, r);
  });
  base = `http://127.0.0.1:${server.address().port}/api`;
});
test.after(() => server.close());

async function csrf() {
  const res = await fetch(`${base}/auth/csrf`);
  const { data } = await res.json();
  const cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  return { token: data.csrfToken, cookie };
}
const post = (path, body, { token, cookie } = {}) =>
  fetch(`${base}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token && { "X-CSRF-Token": token }),
      ...(cookie && { Cookie: cookie }),
    },
    body: JSON.stringify(body),
  });

test("health endpoint works", async () => {
  const res = await fetch(`${base}/health`);
  assert.strictEqual(res.status, 200);
});

test("unknown route gives 404 JSON", async () => {
  const res = await fetch(`${base}/nope`);
  assert.strictEqual(res.status, 404);
});

test("POST without CSRF token is blocked", async () => {
  const res = await post("/auth/login", {
    identifier: "a@b.com",
    password: "x",
    role: "admin",
  });
  assert.strictEqual(res.status, 403);
  assert.strictEqual((await res.json()).code, "CSRF_INVALID");
});

test("protected route without login gives 401", async () => {
  const res = await fetch(`${base}/auth/me`);
  assert.strictEqual(res.status, 401);
});

test("login with bad body gives 422", async () => {
  const c = await csrf();
  const res = await post(
    "/auth/login",
    { identifier: "a", password: "", role: "hacker" },
    c,
  );
  assert.strictEqual(res.status, 422);
});

test("NoSQL injection in login is rejected", async () => {
  const c = await csrf();
  const res = await post(
    "/auth/login",
    { identifier: { $gt: "" }, password: { $gt: "" }, role: "admin" },
    c,
  );
  assert.strictEqual(res.status, 400);
});

test("weak new password is rejected on reset", async () => {
  const c = await csrf();
  const res = await post(
    "/auth/reset-password",
    { token: "a".repeat(64), newPassword: "weak" },
    c,
  );
  assert.strictEqual(res.status, 422);
});

test("employee only gets valid permissions Admin gave", () => {
  const perms = getEffectivePermissions({
    role: "employee",
    permissions: ["process_deposits", "manage_settings", "fake"],
  });
  assert.deepStrictEqual(perms, ["process_deposits"]);
});

test("customer never gets admin permissions", () => {
  const perms = getEffectivePermissions({
    role: "customer",
    permissions: ["manage_settings"],
  });
  assert.ok(!perms.includes("manage_settings"));
});

test("public account application rejects incomplete details", async () => {
  const c = await csrf();
  const res = await post("/account-applications", { fullName: "A" }, c);
  assert.strictEqual(res.status, 422);
});

test("admin contact enquiry routes load without missing controller handlers", async () => {
  const res = await fetch(`${base}/admin/contact-enquiries`);
  assert.ok([401, 403].includes(res.status));
});

test("admin account application routes load and require authentication", async () => {
  const res = await fetch(`${base}/admin/account-applications`);
  assert.ok([401, 403].includes(res.status));
});
