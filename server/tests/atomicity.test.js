// Rollback / atomicity tests: a failure in the MIDDLE of a money operation must leave NO trace.
// Faults are injected into the real code path (the ledger write or the transfer record).
// Own database (name + "_atom"). Needs a MongoDB replica set and TEST_DB_URL (name must contain "test").
const test = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-test-secret-test-secret-123456";
process.env.BCRYPT_ROUNDS = "4";

let TEST_DB_URL = null;
if (process.env.TEST_DB_URL) {
  const u = new URL(process.env.TEST_DB_URL);
  u.pathname = `${u.pathname}_atom`;
  TEST_DB_URL = u.toString();
}
const dbName = TEST_DB_URL ? new URL(TEST_DB_URL).pathname.replace("/", "") : "";
const skip =
  !TEST_DB_URL || !/test/i.test(dbName)
    ? 'Set TEST_DB_URL to a database whose name contains "test"'
    : false;
const T = (name, fn) => test(name, { skip }, fn);
const { Agent, key } = require("./helpers");
const PASS = "Passw0rd!x";

let app, server, base, User, BankAccount, Transaction, Transfer, TransferUsage, ApprovalRequest;
const S = {};
const bal = async (id) => (await BankAccount.findById(id)).balance;
const total = async () => (await BankAccount.aggregate([{ $group: { _id: null, t: { $sum: "$balance" } } }]))[0]?.t || 0;

// Make the Nth call of Model[method] throw. Returns a function that restores the original.
function failOn(Model, method, nth) {
  const original = Model[method];
  let calls = 0;
  Model[method] = function (...args) {
    calls++;
    if (calls === nth) return Promise.reject(new Error("INJECTED FAILURE"));
    return original.apply(this, args);
  };
  return () => { Model[method] = original; };
}

test.before(async () => {
  if (skip) return;
  await mongoose.connect(TEST_DB_URL);
  await mongoose.connection.dropDatabase();
  app = require("../app");
  User = require("../models/User");
  BankAccount = require("../models/BankAccount");
  Transaction = require("../models/Transaction");
  Transfer = require("../models/Transfer");
  TransferUsage = require("../models/TransferUsage");
  ApprovalRequest = require("../models/ApprovalRequest");
  for (const m of Object.values(mongoose.models)) await m.syncIndexes();
  await User.create({ role: "admin", fullName: "Admin", email: "admin@test.com", passwordHash: await User.hashPassword(PASS) });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}/api`;
});
test.after(async () => {
  if (server) server.close();
  if (!skip) await mongoose.disconnect();
});

T("setup: customer with two accounts, an employee", async () => {
  S.admin = new Agent(base);
  assert.strictEqual((await S.admin.login("admin@test.com", PASS, "admin")).status, 200);
  S.usd = (await S.admin.post("/currencies", { code: "USD", name: "US Dollar", symbol: "$" })).data._id;
  S.br = (await S.admin.post("/branches", { name: "Main", code: "AT001" })).data._id;
  const emp = await S.admin.post("/employees", { fullName: "Emp", email: "emp@test.com", password: PASS, phone: "+911234567890", dateOfBirth: "1990-05-15", branch: S.br, designation: "Teller" });
  assert.strictEqual(emp.status, 201);
  const cu = await S.admin.post("/customers", { fullName: "Cust", email: "c@test.com", password: PASS, phone: "+911234567890", dateOfBirth: "1990-05-15", branch: S.br, assignedEmployee: emp.data._id }); // employees may only handle money of customers assigned to them
  assert.strictEqual(cu.status, 201);
  const mk = async (type, opening) => (await S.admin.post("/accounts", { customer: cu.data._id, type, openingBalance: opening, currency: S.usd })).data._id;
  S.sav = await mk("savings", "1000.00");
  S.cur = await mk("current", "200.00");
  S.cust = new Agent(base);
  S.emp = new Agent(base);
  assert.strictEqual((await S.cust.login("c@test.com", PASS, "customer")).status, 200);
  assert.strictEqual((await S.emp.login("emp@test.com", PASS, "employee")).status, 200);
  assert.strictEqual(await bal(S.sav), 100000);
  S.money = await total();
});

const snapshot = async () => ({
  sav: await bal(S.sav), cur: await bal(S.cur), total: await total(),
  txns: await Transaction.countDocuments(), transfers: await Transfer.countDocuments(),
  usage: (await TransferUsage.find().lean()).map((u) => u.total).reduce((a, b) => a + b, 0),
});

T("transfer: failure while writing the CREDIT ledger row rolls the DEBIT back too", async () => {
  const before = await snapshot();
  const restore = failOn(Transaction, "create", 2); // 1st = debit row, 2nd = credit row
  const idem = key();
  let r;
  try { r = await S.cust.post("/transfers", { fromAccount: S.sav, toAccount: S.cur, amount: 100, password: PASS }, { "Idempotency-Key": idem }); }
  finally { restore(); }
  assert.ok(r.status >= 500, `expected a server error, got ${r.status}`);
  assert.deepStrictEqual(await snapshot(), before); // balances, ledger, transfers, daily-limit counter: all untouched

  // The same request can be retried safely and then moves money exactly once.
  const ok = await S.cust.post("/transfers", { fromAccount: S.sav, toAccount: S.cur, amount: 100, password: PASS }, { "Idempotency-Key": idem });
  assert.strictEqual(ok.status, 201);
  assert.strictEqual(await bal(S.sav), before.sav - 10000);
  assert.strictEqual(await bal(S.cur), before.cur + 10000);
  const again = await S.cust.post("/transfers", { fromAccount: S.sav, toAccount: S.cur, amount: 100, password: PASS }, { "Idempotency-Key": idem });
  assert.ok([200, 201].includes(again.status));
  assert.strictEqual(await bal(S.sav), before.sav - 10000); // replay did not move money again
  assert.strictEqual(await total(), S.money);
});

T("transfer: failure while saving the transfer RECORD rolls back debit, credit and ledger", async () => {
  const before = await snapshot();
  const restore = failOn(Transfer, "create", 1);
  let r;
  try { r = await S.cust.post("/transfers", { fromAccount: S.sav, toAccount: S.cur, amount: 50, password: PASS }, { "Idempotency-Key": key() }); }
  finally { restore(); }
  assert.ok(r.status >= 500);
  assert.deepStrictEqual(await snapshot(), before);
});

T("transfer: failure at the very first step (debit ledger row) changes nothing", async () => {
  const before = await snapshot();
  const restore = failOn(Transaction, "create", 1);
  let r;
  try { r = await S.cust.post("/transfers", { fromAccount: S.sav, toAccount: S.cur, amount: 50, password: PASS }, { "Idempotency-Key": key() }); }
  finally { restore(); }
  assert.ok(r.status >= 500);
  assert.deepStrictEqual(await snapshot(), before);
});

T("deposit: ledger failure leaves the balance untouched; retry works once", async () => {
  const before = await snapshot();
  const restore = failOn(Transaction, "create", 1);
  const idem = key();
  let r;
  try { r = await S.admin.post("/deposits", { account: S.sav, amount: "25.00" }, { "Idempotency-Key": idem }); }
  finally { restore(); }
  assert.ok(r.status >= 500);
  assert.deepStrictEqual(await snapshot(), before);
  assert.strictEqual((await S.admin.post("/deposits", { account: S.sav, amount: "25.00" }, { "Idempotency-Key": idem })).status, 201);
  assert.strictEqual(await bal(S.sav), before.sav + 2500);
  S.money += 2500;
});

T("withdrawal: ledger failure leaves the balance untouched", async () => {
  const before = await snapshot();
  const restore = failOn(Transaction, "create", 1);
  let r;
  try { r = await S.admin.post("/withdrawals", { account: S.sav, amount: "25.00" }, { "Idempotency-Key": key() }); }
  finally { restore(); }
  assert.ok(r.status >= 500);
  assert.deepStrictEqual(await snapshot(), before);
});

T("approval: if executing fails the request stays PENDING and no money moves; then it runs exactly once", async () => {
  const q = await S.emp.post("/deposits", { account: S.cur, amount: "10000.00" }, { "Idempotency-Key": key() });
  assert.strictEqual(q.status, 202, JSON.stringify(q.body));
  const id = q.data._id;
  const before = await snapshot();

  const restore = failOn(Transaction, "create", 1);
  let r;
  try { r = await S.admin.post(`/approvals/${id}/approve`, {}); } finally { restore(); }
  assert.ok(r.status >= 500, `got ${r.status}`);
  assert.deepStrictEqual(await snapshot(), before);
  assert.strictEqual((await ApprovalRequest.findById(id)).status, "pending");

  assert.strictEqual((await S.admin.post(`/approvals/${id}/approve`, {})).status, 200);
  assert.strictEqual(await bal(S.cur), before.cur + 1000000);
  assert.strictEqual((await ApprovalRequest.findById(id)).status, "approved");
  // a second approve must not pay again
  const second = await S.admin.post(`/approvals/${id}/approve`, {});
  assert.ok(second.status >= 400);
  assert.strictEqual(await bal(S.cur), before.cur + 1000000);
  S.money += 1000000;
});

T("a rejected request never touches a balance", async () => {
  const q = await S.emp.post("/deposits", { account: S.cur, amount: "10000.00" }, { "Idempotency-Key": key() });
  const before = await snapshot();
  const rej = await S.admin.post(`/approvals/${q.data._id}/reject`, { reason: "not valid" });
  assert.strictEqual(rej.status, 200);
  assert.deepStrictEqual(await snapshot(), before);
});

T("money is conserved: balances equal the sum of every ledger entry", async () => {
  const ledger = await Transaction.aggregate([{ $group: { _id: null, t: { $sum: { $cond: [{ $eq: ["$direction", "credit"] }, "$amount", { $multiply: ["$amount", -1] }] } } } }]);
  assert.strictEqual(await total(), ledger[0].t);
  assert.strictEqual(await total(), S.money);
});
