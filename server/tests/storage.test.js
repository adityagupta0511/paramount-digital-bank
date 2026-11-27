// Document storage tests: Cloudinary driver (with an in-memory fake SDK), failure handling,
// and local files staying readable after switching drivers.
// Uses its OWN database (name + "_st"). Needs TEST_DB_URL (name must contain "test").
const os = require("os");
const fs = require("fs");
const path = require("path");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-test-secret-test-secret-123456";
process.env.BCRYPT_ROUNDS = "4";
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "pb-st-uploads-"));

const test = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");

let TEST_DB_URL = null;
if (process.env.TEST_DB_URL) {
  const u = new URL(process.env.TEST_DB_URL);
  u.pathname = `${u.pathname}_st`;
  TEST_DB_URL = u.toString();
}
const dbName = TEST_DB_URL ? new URL(TEST_DB_URL).pathname.replace("/", "") : "";
const skip =
  !TEST_DB_URL || !/test/i.test(dbName)
    ? 'Set TEST_DB_URL to a database whose name contains "test"'
    : false;

const { Agent } = require("./helpers");
const PASS = "Passw0rd!x";
const T = (name, fn) => test(name, { skip }, fn);
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF");
const form = (buf, name, type, fields = {}) => {
  const fd = new FormData();
  fd.append("file", new Blob([buf], { type }), name);
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return fd;
};

// ---- fake Cloudinary SDK: keeps files in memory, records every call ----
const cloud = { files: new Map(), calls: [], failUpload: false, failDestroy: false };
const fakeSdk = {
  uploader: {
    upload_stream(opts, cb) {
      cloud.calls.push({ op: "upload", opts });
      const chunks = [];
      return {
        end(buf) {
          chunks.push(buf);
          if (cloud.failUpload) return cb(new Error("cloudinary down"));
          cloud.files.set(opts.public_id, Buffer.concat(chunks));
          cb(null, { public_id: opts.public_id });
        },
      };
    },
    async destroy(id, opts) {
      cloud.calls.push({ op: "destroy", id, opts });
      if (cloud.failDestroy) throw new Error("cloudinary down");
      cloud.files.delete(id);
      return { result: "ok" };
    },
  },
  url(id, opts) {
    cloud.calls.push({ op: "url", id, opts });
    return `https://fake.cloudinary.test/signed/${encodeURIComponent(id)}`;
  },
};
const realFetch = global.fetch;
global.fetch = async (url, init) => {
  const s = String(url);
  if (s.startsWith("https://fake.cloudinary.test/signed/")) {
    const id = decodeURIComponent(s.split("/signed/")[1]);
    return cloud.files.has(id)
      ? new Response(cloud.files.get(id), { status: 200 })
      : new Response("nope", { status: 404 });
  }
  return realFetch(url, init);
};

let app, server, base, env, storage, User, Upload;
const S = {};

test.before(async () => {
  if (skip) return;
  await mongoose.connect(TEST_DB_URL);
  await mongoose.connection.dropDatabase();
  app = require("../app");
  ({ env } = require("../config/env"));
  storage = require("../services/storage");
  User = require("../models/User");
  Upload = require("../models/Upload");
  for (const m of Object.values(mongoose.models)) await m.syncIndexes();
  const hash = await User.hashPassword(PASS);
  await User.create({ role: "admin", fullName: "Admin", email: "admin@test.com", passwordHash: hash });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}/api`;
});

test.after(async () => {
  global.fetch = realFetch;
  if (server) server.close();
  if (!skip) await mongoose.disconnect();
  fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true });
});

T("setup: branch, two customers", async () => {
  S.admin = new Agent(base);
  assert.strictEqual((await S.admin.login("admin@test.com", PASS, "admin")).status, 200);
  const br = await S.admin.post("/branches", { name: "Main", code: "ST001" });
  assert.strictEqual(br.status, 201);
  for (const n of [1, 2]) {
    const c = await S.admin.post("/customers", {
      fullName: `Cust ${n}`, email: `c${n}@test.com`, password: PASS,
      phone: "+911234567890", dateOfBirth: "1990-05-15", branch: br.data._id,
    });
    assert.strictEqual(c.status, 201);
    S[`c${n}`] = new Agent(base);
    assert.strictEqual((await S[`c${n}`].login(`c${n}@test.com`, PASS, "customer")).status, 200);
  }
});

T("local driver is the default and stores files on disk", async () => {
  assert.strictEqual(env.storageDriver, "local");
  const up = await S.c1.upload("/uploads/me/documents", form(PDF, "id.pdf", "application/pdf", { kind: "identity_document" }));
  assert.strictEqual(up.status, 201);
  S.localDoc = up.data._id;
  const rec = await Upload.findById(S.localDoc);
  assert.strictEqual(rec.storage, "local");
  assert.ok(fs.existsSync(path.join(process.env.UPLOAD_DIR, "private", rec.storedName)));
});

T("cloudinary driver: upload goes to Cloudinary as private (authenticated), not to disk", async () => {
  env.storageDriver = "cloudinary";
  Object.assign(env.cloudinary, { cloudName: "x", apiKey: "y", apiSecret: "z", folder: "paramount-bank" });
  storage.drivers.cloudinary._setClient(fakeSdk);

  const before = fs.readdirSync(path.join(process.env.UPLOAD_DIR, "private")).length;
  const up = await S.c1.upload("/uploads/me/documents", form(PDF, "addr.pdf", "application/pdf", { kind: "address_proof" }));
  assert.strictEqual(up.status, 201);
  S.cloudDoc = up.data._id;
  const rec = await Upload.findById(S.cloudDoc);
  assert.strictEqual(rec.storage, "cloudinary");
  assert.strictEqual(rec.sha256.length, 64);
  assert.strictEqual(fs.readdirSync(path.join(process.env.UPLOAD_DIR, "private")).length, before); // nothing new on disk
  const call = cloud.calls.find((c) => c.op === "upload");
  assert.strictEqual(call.opts.type, "authenticated"); // no public URL
  assert.strictEqual(call.opts.overwrite, false);
  assert.match(call.opts.public_id, /^paramount-bank\/private\/[0-9a-f]{32}\.pdf$/);
  assert.ok(cloud.files.get(call.opts.public_id).equals(PDF)); // bytes stored unchanged
  assert.strictEqual(up.data.storedName, undefined); // internal name is never exposed
});

T("cloudinary files download only for the owner/permitted staff, via a signed URL", async () => {
  const dl = await S.c1.raw("GET", `/uploads/${S.cloudDoc}/download`);
  assert.strictEqual(dl.status, 200);
  assert.ok(dl.buffer.equals(PDF));
  assert.strictEqual(dl.headers.get("cache-control"), "private, no-store");
  assert.ok(cloud.calls.some((c) => c.op === "url" && c.opts.sign_url === true && c.opts.type === "authenticated"));

  assert.strictEqual((await S.c2.raw("GET", `/uploads/${S.cloudDoc}/download`)).status, 404); // other customer
  assert.strictEqual((await new Agent(base).raw("GET", `/uploads/${S.cloudDoc}/download`)).status, 401); // not logged in
  assert.strictEqual((await S.admin.raw("GET", `/uploads/${S.cloudDoc}/download`)).status, 200); // admin
});

T("old local files stay readable after switching to cloudinary", async () => {
  assert.strictEqual(env.storageDriver, "cloudinary");
  const dl = await S.c1.raw("GET", `/uploads/${S.localDoc}/download`);
  assert.strictEqual(dl.status, 200);
  assert.ok(dl.buffer.equals(PDF));
});

T("failed cloud upload: clear error, no database record, no file", async () => {
  cloud.failUpload = true;
  const n = await Upload.countDocuments();
  const up = await S.c1.upload("/uploads/me/documents", form(PDF, "x.pdf", "application/pdf", { kind: "profile_document" }));
  cloud.failUpload = false;
  assert.strictEqual(up.status, 502);
  assert.strictEqual(up.body.code, "STORAGE_FAILED");
  assert.strictEqual(await Upload.countDocuments(), n);
});

T("failed cloud delete keeps the record (nothing orphaned); later delete removes both", async () => {
  cloud.failDestroy = true;
  const bad = await S.c1.request("DELETE", `/uploads/${S.cloudDoc}`);
  cloud.failDestroy = false;
  assert.strictEqual(bad.status, 502);
  assert.ok(await Upload.findById(S.cloudDoc));

  assert.strictEqual((await S.c2.request("DELETE", `/uploads/${S.cloudDoc}`)).status, 404); // not the owner
  const rec = await Upload.findById(S.cloudDoc);
  const ok = await S.c1.request("DELETE", `/uploads/${S.cloudDoc}`);
  assert.strictEqual(ok.status, 200);
  assert.strictEqual(await Upload.findById(S.cloudDoc), null);
  assert.ok(![...cloud.files.keys()].some((k) => k.endsWith(rec.storedName)));
});

T("validation still applies with cloudinary: wrong type and too-big files never reach the cloud", async () => {
  const before = cloud.calls.filter((c) => c.op === "upload").length;
  const exe = Buffer.concat([Buffer.from("MZ\x90\x00", "latin1"), Buffer.alloc(100, 7)]);
  const bad = await S.c1.upload("/uploads/me/documents", form(exe, "evil.pdf", "application/pdf", { kind: "identity_document" }));
  assert.strictEqual(bad.status, 422);
  const big = Buffer.concat([PDF, Buffer.alloc(5 * 1024 * 1024 + 10, 1)]);
  const huge = await S.c1.upload("/uploads/me/documents", form(big, "big.pdf", "application/pdf", { kind: "identity_document" }));
  assert.strictEqual(huge.status, 413);
  assert.strictEqual(cloud.calls.filter((c) => c.op === "upload").length, before);
});

T("env check: cloudinary driver without credentials is rejected at startup", async () => {
  const { validateEnv } = require("../config/env");
  const saved = { ...env.cloudinary };
  env.cloudinary.apiSecret = undefined;
  assert.throws(() => validateEnv(), /CLOUDINARY_API_SECRET/);
  Object.assign(env.cloudinary, saved);
  env.storageDriver = "nonsense";
  assert.throws(() => validateEnv(), /STORAGE_DRIVER/);
  env.storageDriver = "local";
});
