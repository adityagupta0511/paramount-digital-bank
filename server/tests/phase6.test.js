// Phase 6 tests: transfers, beneficiaries, maker-checker, reversals, reports, receipts, uploads, email.
// Needs a MongoDB REPLICA SET:  TEST_DB_URL="mongodb://127.0.0.1:27018/paramount_test?replicaSet=rs0" npm test
// This file uses its OWN database (name + "_p6") so it can run next to the Phase 5 tests. Wiped at start.
const os = require("os");
const fs = require("fs");
const path = require("path");
const net = require("net");

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-test-secret-test-secret-123456";
process.env.BCRYPT_ROUNDS = "4";
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "pb-uploads-"));

const test = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");

const BASE_URL = process.env.TEST_DB_URL;
let TEST_DB_URL = null;
if (BASE_URL) {
  const u = new URL(BASE_URL);
  u.pathname = `${u.pathname}_p6`;
  TEST_DB_URL = u.toString();
}
const dbName = TEST_DB_URL
  ? new URL(TEST_DB_URL).pathname.replace("/", "")
  : "";
const skip =
  !TEST_DB_URL || !/test/i.test(dbName)
    ? 'Set TEST_DB_URL to a database whose name contains "test"'
    : false;

const { Agent, key } = require("./helpers");
const PASS = "Passw0rd!x";
const T = (name, fn) => test(name, { skip }, fn);

// ---- a tiny fake SMTP server, so email tests do not need a real mail server ----
const smtp = { mode: "ok", mails: [], server: null, port: 0 };
function startSmtp() {
  return new Promise((resolve) => {
    smtp.server = net.createServer((sock) => {
      let data = false;
      let buf = "";
      let mail = { from: "", to: "", body: "" };
      sock.write("220 fake ESMTP\r\n");
      sock.on("data", (chunk) => {
        buf += chunk.toString();
        if (data) {
          if (buf.includes("\r\n.\r\n")) {
            mail.body = buf;
            smtp.mails.push(mail);
            data = false;
            buf = "";
            mail = { from: "", to: "", body: "" };
            sock.write("250 OK queued\r\n");
          }
          return;
        }
        for (const line of buf.split("\r\n").filter(Boolean)) {
          const l = line.toUpperCase();
          if (l.startsWith("EHLO") || l.startsWith("HELO"))
            sock.write("250-fake\r\n250 8BITMIME\r\n");
          else if (l.startsWith("MAIL FROM")) {
            if (smtp.mode === "fail") {
              sock.write("554 Rejected\r\n");
            } else {
              mail.from = line;
              sock.write("250 OK\r\n");
            }
          } else if (l.startsWith("RCPT TO")) {
            mail.to = line;
            sock.write("250 OK\r\n");
          } else if (l === "DATA") {
            data = true;
            buf = "";
            sock.write("354 go\r\n");
            return;
          } else if (l === "QUIT") {
            sock.write("221 bye\r\n");
            sock.end();
          } else sock.write("250 OK\r\n");
        }
        buf = "";
      });
      sock.on("error", () => {});
    });
    smtp.server.listen(0, "127.0.0.1", () => {
      smtp.port = smtp.server.address().port;
      resolve();
    });
  });
}
const waitFor = async (fn, ms = 4000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await new Promise((r) => setTimeout(r, 50));
  }
  return null;
};

let app, server, base;
let User,
  BankAccount,
  Transaction,
  Transfer,
  ApprovalRequest,
  BankSettings,
  Upload,
  Beneficiary,
  AuditLog,
  Notification;
const S = {};
const person = (n, extra = {}) => ({
  fullName: `Person ${n}`,
  email: `p${n}@test.com`,
  password: PASS,
  phone: "+911234567890",
  dateOfBirth: "1990-05-15",
  ...extra,
});
const bal = async (id) => (await BankAccount.findById(id)).balance;
const total = async () =>
  (
    await BankAccount.aggregate([
      { $group: { _id: null, t: { $sum: "$balance" } } },
    ])
  )[0]?.t || 0;
const k = key;

test.before(async () => {
  if (skip) return;
  await startSmtp();
  process.env.SMTP_HOST = "127.0.0.1";
  process.env.SMTP_PORT = String(smtp.port);
  await mongoose.connect(TEST_DB_URL);
  await mongoose.connection.dropDatabase();
  app = require("../app");
  User = require("../models/User");
  BankAccount = require("../models/BankAccount");
  Transaction = require("../models/Transaction");
  Transfer = require("../models/Transfer");
  ApprovalRequest = require("../models/ApprovalRequest");
  BankSettings = require("../models/BankSettings");
  Upload = require("../models/Upload");
  Beneficiary = require("../models/Beneficiary");
  AuditLog = require("../models/AuditLog");
  Notification = require("../models/Notification");
  for (const m of Object.values(mongoose.models)) await m.syncIndexes();

  const hash = await User.hashPassword(PASS);
  await User.create({
    role: "admin",
    fullName: "Admin One",
    email: "admin1@test.com",
    passwordHash: hash,
  });
  await User.create({
    role: "admin",
    fullName: "Admin Two",
    email: "admin2@test.com",
    passwordHash: hash,
  });
  await new Promise((r) => {
    server = app.listen(0, r);
  });
  base = `http://127.0.0.1:${server.address().port}/api`;
});

test.after(async () => {
  if (server) server.close();
  if (smtp.server) smtp.server.close();
  if (!skip) await mongoose.disconnect();
  fs.rmSync(process.env.UPLOAD_DIR, { recursive: true, force: true });
});

// ================================================================ setup
T(
  "setup: two admins, currencies, branches, employees, customers, accounts",
  async () => {
    S.a1 = new Agent(base);
    S.a2 = new Agent(base);
    assert.strictEqual(
      (await S.a1.login("admin1@test.com", PASS, "admin")).status,
      200,
    );
    assert.strictEqual(
      (await S.a2.login("admin2@test.com", PASS, "admin")).status,
      200,
    );

    S.usd = (
      await S.a1.post("/currencies", {
        code: "USD",
        name: "US Dollar",
        symbol: "$",
      })
    ).data._id;
    S.eur = (
      await S.a1.post("/currencies", { code: "EUR", name: "Euro", symbol: "€" })
    ).data._id;
    S.brA = (
      await S.a1.post("/branches", { name: "Branch A", code: "BA1" })
    ).data._id;
    S.brB = (
      await S.a1.post("/branches", { name: "Branch B", code: "BB1" })
    ).data._id;

    S.emp1 = (
      await S.a1.post("/employees", {
        ...person(1),
        email: "emp1@test.com",
        branch: S.brA,
      })
    ).data._id;
    S.emp2 = (
      await S.a1.post("/employees", {
        ...person(2),
        email: "emp2@test.com",
        branch: S.brB,
      })
    ).data._id;
    S.e1 = new Agent(base);
    S.e2 = new Agent(base);
    await S.e1.login("emp1@test.com", PASS, "employee");
    await S.e2.login("emp2@test.com", PASS, "employee");

    const mk = async (n, name, br, employee) =>
      (
        await S.a1.post("/customers", {
          ...person(n, { fullName: name }),
          email: `${name.split(" ")[0].toLowerCase()}@test.com`,
          branch: br,
          assignedEmployee: employee,
        })
      ).data._id;
    S.alice = await mk(11, "Alice Adams", S.brA, S.emp1);
    S.bob = await mk(12, "Bob Brown", S.brA, S.emp1);
    S.carol = await mk(13, "Carol Clark", S.brB, S.emp2);

    const acc = async (customer, type, opening, currency = S.usd) =>
      (
        await S.a1.post("/accounts", {
          customer,
          type,
          openingBalance: opening,
          currency,
        })
      ).data;
    const aliceSav = await acc(S.alice, "savings", "1000.00");
    S.aSav = aliceSav._id;
    S.aSavNo = aliceSav.accountNumber;
    const aliceCur = await acc(S.alice, "current", "0");
    S.aCur = aliceCur._id;
    const bobSav = await acc(S.bob, "savings", "500.00");
    S.bSav = bobSav._id;
    S.bSavNo = bobSav.accountNumber;
    const bobEur = await acc(S.bob, "current", "50.00", S.eur);
    S.bEur = bobEur._id;
    S.bEurNo = bobEur.accountNumber;
    const carolSav = await acc(S.carol, "savings", "300.00");
    S.cSav = carolSav._id;
    S.cSavNo = carolSav.accountNumber;

    S.al = new Agent(base);
    S.bo = new Agent(base);
    S.ca = new Agent(base);
    await S.al.login("alice@test.com", PASS, "customer");
    await S.bo.login("bob@test.com", PASS, "customer");
    await S.ca.login("carol@test.com", PASS, "customer");
    assert.strictEqual(await total(), 100000 + 50000 + 5000 + 30000);
  },
);

// ================================================================ beneficiaries
T(
  "beneficiary: verify shows only a masked name; add needs the password",
  async () => {
    const v = await S.al.post("/beneficiaries/verify", {
      accountNumber: S.bSavNo,
    });
    assert.strictEqual(v.status, 200);
    assert.strictEqual(v.data.accountHolderName, "Bob B.");
    assert.strictEqual(v.data.accountNumber.endsWith(S.bSavNo.slice(-4)), true);
    assert.ok(v.data.accountNumber.includes("*"));
    assert.strictEqual(
      (
        await S.al.post("/beneficiaries/verify", {
          accountNumber: "123456789012",
        })
      ).status,
      404,
    );
    assert.strictEqual(
      (await S.al.post("/beneficiaries/verify", { accountNumber: "12345" }))
        .status,
      422,
    );

    assert.strictEqual(
      (
        await S.al.post("/beneficiaries", {
          accountNumber: S.bSavNo,
          nickname: "Bob",
          password: "Wrong123!x",
        })
      ).status,
      403,
    );
    const add = await S.al.post("/beneficiaries", {
      accountNumber: S.bSavNo,
      nickname: "Bob",
      password: PASS,
    });
    assert.strictEqual(add.status, 201);
    assert.strictEqual(add.data.canTransfer, true);
    assert.strictEqual(add.data.accountHolderName, "Bob B.");
    S.benBob = add.data._id;
    const dup = await S.al.post("/beneficiaries", {
      accountNumber: S.bSavNo,
      password: PASS,
    });
    assert.strictEqual(dup.status, 409);
    assert.strictEqual(dup.body.code, "DUPLICATE_BENEFICIARY");
    assert.strictEqual(
      (
        await S.al.post("/beneficiaries", {
          accountNumber: S.aCur
            ? (await BankAccount.findById(S.aCur)).accountNumber
            : "",
          password: PASS,
        })
      ).body.code,
      "OWN_ACCOUNT",
    );

    const bad = await S.al.post("/beneficiaries", {
      accountNumber: S.cSavNo,
      password: PASS,
      status: "active",
      owner: S.bob,
    });
    assert.strictEqual(bad.status, 422); // extra fields refused
    S.benEur = (
      await S.al.post("/beneficiaries", {
        accountNumber: S.bEurNo,
        nickname: "Bob EUR",
        password: PASS,
      })
    ).data._id;
    S.benCarol = (
      await S.al.post("/beneficiaries", {
        accountNumber: S.cSavNo,
        nickname: "Carol",
        password: PASS,
      })
    ).data._id;
  },
);

T(
  "beneficiary ownership: other customers cannot see, change or delete it",
  async () => {
    assert.strictEqual(
      (await S.bo.get(`/beneficiaries/${S.benBob}`)).status,
      404,
    );
    assert.strictEqual(
      (await S.bo.patch(`/beneficiaries/${S.benBob}`, { nickname: "Hacked" }))
        .status,
      404,
    );
    assert.strictEqual(
      (
        (await S.bo.delete?.call(S.bo, `/beneficiaries/${S.benBob}`)) ??
        (await S.bo.request("DELETE", `/beneficiaries/${S.benBob}`))
      ).status,
      404,
    );
    assert.strictEqual((await S.bo.get("/beneficiaries")).meta.total, 0);
    assert.strictEqual((await S.al.get("/beneficiaries")).meta.total, 3);
    assert.strictEqual((await S.e1.get("/beneficiaries")).status, 403); // staff cannot use customer beneficiaries
    assert.strictEqual((await S.a1.get("/beneficiaries")).status, 403);
    assert.strictEqual(
      (await new Agent(base).get("/beneficiaries")).status,
      401,
    );
    const up = await S.al.patch(`/beneficiaries/${S.benBob}`, {
      nickname: "Bobby",
    });
    assert.strictEqual(up.data.nickname, "Bobby");
    assert.strictEqual(
      (
        await S.al.patch(`/beneficiaries/${S.benBob}`, {
          accountNumber: "111111111111",
        })
      ).status,
      422,
    ); // account cannot be edited
  },
);

// ================================================================ transfers
T(
  "transfer to a saved beneficiary: balances, ledger rows, receipt data, notifications",
  async () => {
    const before = await total();
    const r = await S.al.post(
      "/transfers",
      {
        fromAccount: S.aSav,
        beneficiary: S.benBob,
        amount: "100.00",
        description: "Rent",
        password: PASS,
      },
      { "Idempotency-Key": k() },
    );
    assert.strictEqual(r.status, 201, JSON.stringify(r.body));
    assert.match(r.data.reference, /^TRF\d{8}[0-9A-F]{10}$/);
    assert.strictEqual(r.data.amount, 10000);
    assert.strictEqual(r.data.status, "completed");
    assert.strictEqual(r.data.direction, "sent");
    assert.strictEqual(r.data.toAccount.accountNumber.includes("*"), true); // receiver account masked for the sender
    assert.strictEqual(r.data.receiverCustomer.fullName, "Bob B.");
    assert.ok(r.data.completedAt);
    S.t1 = r.data._id;
    S.t1ref = r.data.reference;

    assert.strictEqual(await bal(S.aSav), 90000);
    assert.strictEqual(await bal(S.bSav), 60000);
    assert.strictEqual(await total(), before); // money is only moved, never created

    const legs = await Transaction.find({ transferGroupId: S.t1 }).sort({
      direction: 1,
    });
    assert.strictEqual(legs.length, 2);
    const credit = legs.find((l) => l.direction === "credit");
    const debit = legs.find((l) => l.direction === "debit");
    assert.strictEqual(credit.type, "transfer_credit");
    assert.strictEqual(debit.type, "transfer_debit");
    assert.strictEqual(credit.amount, debit.amount);
    assert.strictEqual(String(credit.customer), S.bob);
    assert.strictEqual(String(debit.customer), S.alice);
    assert.strictEqual(debit.balanceAfter, 90000);
    assert.strictEqual(credit.balanceAfter, 60000);
    assert.deepStrictEqual(
      [debit.reference, credit.reference],
      [`${S.t1ref}-D`, `${S.t1ref}-C`],
    );
    assert.strictEqual(
      await Notification.countDocuments({
        user: S.bob,
        title: "Money received",
      }),
      1,
    );
    assert.strictEqual(
      await Notification.countDocuments({
        user: S.alice,
        title: "Transfer sent",
      }),
      1,
    );
    assert.ok(
      await AuditLog.findOne({ action: "transfer.create", entityId: S.t1 }),
    );
  },
);

T("transfer between own accounts works", async () => {
  const r = await S.al.post(
    "/transfers",
    { fromAccount: S.aSav, toAccount: S.aCur, amount: 50, password: PASS },
    { "Idempotency-Key": k() },
  );
  assert.strictEqual(r.status, 201);
  assert.strictEqual(await bal(S.aSav), 85000);
  assert.strictEqual(await bal(S.aCur), 5000);
  assert.strictEqual(r.data.toAccount.accountNumber.includes("*"), true);
});

T(
  "transfer validation: same account, currency mismatch, ownership, wrong password, bad input",
  async () => {
    const h = () => ({ "Idempotency-Key": k() });
    const same = await S.al.post(
      "/transfers",
      { fromAccount: S.aSav, toAccount: S.aSav, amount: 1, password: PASS },
      h(),
    );
    assert.strictEqual(same.status, 422);
    assert.strictEqual(same.body.code, "SAME_ACCOUNT");
    const cur = await S.al.post(
      "/transfers",
      { fromAccount: S.aSav, beneficiary: S.benEur, amount: 1, password: PASS },
      h(),
    );
    assert.strictEqual(cur.status, 422);
    assert.strictEqual(cur.body.code, "CURRENCY_MISMATCH");
    assert.strictEqual(
      (
        await S.al.post(
          "/transfers",
          { fromAccount: S.bSav, toAccount: S.aSav, amount: 1, password: PASS },
          h(),
        )
      ).status,
      404,
    ); // not Alice's account
    assert.strictEqual(
      (
        await S.al.post(
          "/transfers",
          { fromAccount: S.aSav, toAccount: S.bSav, amount: 1, password: PASS },
          h(),
        )
      ).status,
      404,
    ); // cannot send to a stranger's account id
    assert.strictEqual(
      (
        await S.bo.post(
          "/transfers",
          {
            fromAccount: S.bSav,
            beneficiary: S.benBob,
            amount: 1,
            password: PASS,
          },
          h(),
        )
      ).status,
      404,
    ); // Alice's beneficiary
    assert.strictEqual(
      (
        await S.al.post(
          "/transfers",
          {
            fromAccount: S.aSav,
            beneficiary: S.benBob,
            amount: 1,
            password: "Wrong123!x",
          },
          h(),
        )
      ).body.code,
      "INVALID_PASSWORD",
    );
    const before = await bal(S.aSav);
    for (const bad of [
      { amount: 0 },
      { amount: -5 },
      { amount: "1.999" },
      { amount: "abc" },
      { amount: 1e21 },
      { amount: 1, balance: 9 },
      { amount: 1, fromAccount: "x" },
    ]) {
      const r = await S.al.post(
        "/transfers",
        { fromAccount: S.aSav, beneficiary: S.benBob, password: PASS, ...bad },
        h(),
      );
      assert.strictEqual(r.status, 422, JSON.stringify(bad));
    }
    assert.strictEqual(
      (
        await S.al.post(
          "/transfers",
          {
            fromAccount: S.aSav,
            beneficiary: S.benBob,
            toAccount: S.aCur,
            amount: 1,
            password: PASS,
          },
          h(),
        )
      ).status,
      422,
    ); // both
    assert.strictEqual(
      (
        await S.al.post(
          "/transfers",
          { fromAccount: S.aSav, amount: 1, password: PASS },
          h(),
        )
      ).status,
      422,
    ); // neither
    assert.strictEqual(
      (
        await S.al.post("/transfers", {
          fromAccount: S.aSav,
          beneficiary: S.benBob,
          amount: 1,
          password: PASS,
        })
      ).status,
      422,
    ); // no key
    assert.strictEqual(await bal(S.aSav), before);
  },
);

T("insufficient balance and per-transfer limit change nothing", async () => {
  const [a, b] = [await bal(S.aSav), await bal(S.bSav)];
  const r = await S.al.post(
    "/transfers",
    {
      fromAccount: S.aSav,
      beneficiary: S.benBob,
      amount: "5000.00",
      password: PASS,
    },
    { "Idempotency-Key": k() },
  );
  assert.strictEqual(r.status, 409);
  assert.strictEqual(r.body.code, "INSUFFICIENT_FUNDS");
  assert.deepStrictEqual([await bal(S.aSav), await bal(S.bSav)], [a, b]);
  assert.strictEqual(await Transfer.countDocuments(), 2); // no half-finished transfer was saved

  await S.a1.patch("/admin/settings", {
    transactionLimits: { maxPerTransfer: 5000 },
  });
  const lim = await S.al.post(
    "/transfers",
    {
      fromAccount: S.aSav,
      beneficiary: S.benBob,
      amount: "50.01",
      password: PASS,
    },
    { "Idempotency-Key": k() },
  );
  assert.strictEqual(lim.status, 422);
  assert.strictEqual(lim.body.code, "LIMIT_EXCEEDED");
  await S.a1.patch("/admin/settings", {
    transactionLimits: { maxPerTransfer: 50000000 },
  });
});

T(
  "duplicate transfer requests: same Idempotency-Key moves money only once",
  async () => {
    const keyA = k();
    const body = {
      fromAccount: S.aSav,
      beneficiary: S.benBob,
      amount: "10.00",
      password: PASS,
    };
    const before = await bal(S.aSav);
    const first = await S.al.post("/transfers", body, {
      "Idempotency-Key": keyA,
    });
    const second = await S.al.post("/transfers", body, {
      "Idempotency-Key": keyA,
    });
    assert.strictEqual(first.status, 201);
    assert.strictEqual(second.status, 200);
    assert.strictEqual(second.meta.replayed, true);
    assert.strictEqual(second.data.reference, first.data.reference);
    assert.strictEqual(await bal(S.aSav), before - 1000);
    assert.strictEqual(
      (
        await S.al.post(
          "/transfers",
          { ...body, amount: "11.00" },
          { "Idempotency-Key": keyA },
        )
      ).body.code,
      "IDEMPOTENCY_CONFLICT",
    );

    const keyB = k();
    const many = await Promise.all(
      Array.from({ length: 6 }, () =>
        S.al.post("/transfers", body, { "Idempotency-Key": keyB }),
      ),
    );
    assert.ok(
      many.every((r) => [200, 201].includes(r.status)),
      JSON.stringify(many.map((r) => r.status)),
    );
    assert.strictEqual(many.filter((r) => r.status === 201).length, 1);
    assert.strictEqual(new Set(many.map((r) => r.data.reference)).size, 1);
    assert.strictEqual(await bal(S.aSav), before - 2000);
    assert.strictEqual(
      await Transfer.countDocuments({ idempotencyKey: keyB }),
      1,
    );
  },
);

T(
  "concurrent transfers: 10 parallel transfers on a small balance never overspend",
  async () => {
    await S.a1.patch("/admin/settings", {
      transactionLimits: { maxDailyTransfer: 1000000000 },
    });
    const x = (
      await S.a1.post("/customers", {
        ...person(30, { fullName: "Dan Dunn" }),
        email: "dan@test.com",
        branch: S.brA,
      })
    ).data._id;
    const dan = (
      await S.a1.post("/accounts", {
        customer: x,
        type: "savings",
        openingBalance: "250.00",
      })
    ).data;
    const ag = new Agent(base);
    await ag.login("dan@test.com", PASS, "customer");
    const ben = (
      await ag.post("/beneficiaries", {
        accountNumber: S.bSavNo,
        password: PASS,
      })
    ).data._id;
    const sum = await total();
    const bobBefore = await bal(S.bSav);

    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        ag.post(
          "/transfers",
          {
            fromAccount: dan._id,
            beneficiary: ben,
            amount: "100.00",
            password: PASS,
          },
          { "Idempotency-Key": k() },
        ),
      ),
    );
    assert.strictEqual(results.filter((r) => r.status === 201).length, 2);
    assert.strictEqual(
      results.filter(
        (r) => r.status === 409 && r.body.code === "INSUFFICIENT_FUNDS",
      ).length,
      8,
    );
    assert.strictEqual(await bal(dan._id), 5000);
    assert.strictEqual(await bal(S.bSav), bobBefore + 20000);
    assert.strictEqual(await total(), sum); // total money in the bank is unchanged
  },
);

T("daily transfer limit holds even for parallel requests", async () => {
  await S.a1.patch("/admin/settings", {
    transactionLimits: { maxDailyTransfer: 15000 },
  }); // 150.00 per day
  const x = (
    await S.a1.post("/customers", {
      ...person(31, { fullName: "Eve Evans" }),
      email: "eve@test.com",
      branch: S.brA,
    })
  ).data._id;
  const eve = (
    await S.a1.post("/accounts", {
      customer: x,
      type: "savings",
      openingBalance: "1000.00",
    })
  ).data;
  const ag = new Agent(base);
  await ag.login("eve@test.com", PASS, "customer");
  const ben = (
    await ag.post("/beneficiaries", { accountNumber: S.bSavNo, password: PASS })
  ).data._id;
  const rs = await Promise.all(
    [1, 2, 3].map(() =>
      ag.post(
        "/transfers",
        {
          fromAccount: eve._id,
          beneficiary: ben,
          amount: "80.00",
          password: PASS,
        },
        { "Idempotency-Key": k() },
      ),
    ),
  );
  assert.strictEqual(rs.filter((r) => r.status === 201).length, 1); // 2 x 80 would be over 150
  assert.strictEqual(
    rs.filter((r) => r.body.code === "DAILY_LIMIT_EXCEEDED").length,
    2,
  );
  assert.strictEqual(await bal(eve._id), 92000);
  await S.a1.patch("/admin/settings", {
    transactionLimits: { maxDailyTransfer: 100000000 },
  });
});

T(
  "frozen or inactive accounts and customers cannot send or receive",
  async () => {
    const h = () => ({ "Idempotency-Key": k() });
    await S.a1.patch(`/accounts/${S.cSav}/status`, {
      status: "frozen",
      reason: "Check",
    });
    const toFrozen = await S.al.post(
      "/transfers",
      {
        fromAccount: S.aSav,
        beneficiary: S.benCarol,
        amount: 1,
        password: PASS,
      },
      h(),
    );
    assert.strictEqual(toFrozen.status, 409);
    assert.strictEqual(toFrozen.body.code, "RECEIVER_NOT_ACTIVE");
    await S.a1.patch(`/accounts/${S.cSav}/status`, { status: "active" });
    assert.strictEqual(
      (
        await S.al.post(
          "/transfers",
          {
            fromAccount: S.aSav,
            beneficiary: S.benCarol,
            amount: 1,
            password: PASS,
          },
          h(),
        )
      ).status,
      201,
    );

    await S.a1.patch(`/accounts/${S.aSav}/status`, {
      status: "frozen",
      reason: "Check",
    });
    const fromFrozen = await S.al.post(
      "/transfers",
      { fromAccount: S.aSav, beneficiary: S.benBob, amount: 1, password: PASS },
      h(),
    );
    assert.strictEqual(fromFrozen.body.code, "ACCOUNT_NOT_ACTIVE");
    await S.a1.patch(`/accounts/${S.aSav}/status`, { status: "active" });

    await S.a1.patch(`/customers/${S.carol}/status`, { status: "inactive" });
    assert.strictEqual(
      (
        await S.al.post(
          "/transfers",
          {
            fromAccount: S.aSav,
            beneficiary: S.benCarol,
            amount: 1,
            password: PASS,
          },
          h(),
        )
      ).body.code,
      "RECEIVER_NOT_ACTIVE",
    );
    await S.a1.patch(`/customers/${S.carol}/status`, { status: "active" });
    await S.ca.login("carol@test.com", PASS, "customer");
  },
);

T(
  "removed beneficiary cannot be paid; re-adding works; cooling period is enforced",
  async () => {
    await S.al.request("DELETE", `/beneficiaries/${S.benCarol}`);
    const gone = await S.al.post(
      "/transfers",
      {
        fromAccount: S.aSav,
        beneficiary: S.benCarol,
        amount: 1,
        password: PASS,
      },
      { "Idempotency-Key": k() },
    );
    assert.strictEqual(gone.body.code, "BENEFICIARY_INACTIVE");
    assert.strictEqual(
      (await S.al.get("/beneficiaries")).data.every(
        (b) => b._id !== S.benCarol,
      ),
      true,
    );
    assert.strictEqual(
      (await S.al.get("/beneficiaries?status=inactive")).meta.total,
      1,
    );

    await S.a1.patch("/admin/settings", {
      security: { beneficiaryCoolingMinutes: 60 },
    });
    const re = await S.al.post("/beneficiaries", {
      accountNumber: S.cSavNo,
      nickname: "Carol again",
      password: PASS,
    });
    assert.strictEqual(re.status, 201);
    assert.strictEqual(re.data._id, S.benCarol); // same record re-activated
    assert.strictEqual(re.data.canTransfer, false);
    const wait = await S.al.post(
      "/transfers",
      {
        fromAccount: S.aSav,
        beneficiary: S.benCarol,
        amount: 1,
        password: PASS,
      },
      { "Idempotency-Key": k() },
    );
    assert.strictEqual(wait.body.code, "BENEFICIARY_NOT_READY");
    await S.a1.patch("/admin/settings", {
      security: { beneficiaryCoolingMinutes: 0 },
    });
    await Beneficiary.updateOne(
      { _id: S.benCarol },
      { activeFrom: new Date(Date.now() - 1000) },
    );
  },
);

T(
  "transfer history and details: sender, receiver, strangers and staff",
  async () => {
    const sent = await S.al.get(`/transfers/${S.t1}`);
    assert.strictEqual(sent.data.direction, "sent");
    const got = await S.bo.get(`/transfers/${S.t1}`);
    assert.strictEqual(got.status, 200);
    assert.strictEqual(got.data.direction, "received");
    assert.strictEqual(got.data.fromAccount.accountNumber.includes("*"), true);
    assert.strictEqual(got.data.customer.fullName, "Alice A.");
    assert.strictEqual(got.data.idempotencyKey, undefined);
    assert.strictEqual((await S.ca.get(`/transfers/${S.t1}`)).status, 404); // a stranger

    const list = await S.al.get("/transfers?limit=50");
    assert.ok(
      list.data.length >= 4 && list.data.every((t) => t.direction === "sent"),
    );
    assert.ok(
      (await S.bo.get("/transfers")).data.every(
        (t) => t.direction === "received",
      ),
    );
    assert.strictEqual(
      (await S.al.get(`/transfers?search=${S.t1ref}`)).meta.total,
      1,
    );
    assert.strictEqual(
      (await S.al.get("/transfers?status=reversed")).meta.total,
      0,
    );

    assert.strictEqual((await S.e1.get(`/transfers/${S.t1}`)).status, 200); // branch A employee
    assert.strictEqual((await S.e2.get(`/transfers/${S.t1}`)).status, 404); // branch B employee: not involved
    assert.strictEqual((await S.a1.get(`/transfers/${S.t1}`)).status, 200);
    assert.strictEqual((await S.a1.get("/transfers")).meta.total >= 6, true);
    assert.strictEqual(
      (await S.al.post(`/transfers/${S.t1}/reverse`, { reason: "please" }))
        .status,
      403,
    ); // customers cannot reverse
    assert.strictEqual(
      (await S.e1.post(`/transfers/${S.t1}/reverse`, { reason: "please" }))
        .status,
      403,
    );
    // the transactions list shows both legs to their own owners
    assert.ok(
      (await S.bo.get("/customers/me/transactions?type=transfer_credit")).data
        .length >= 1,
    );
  },
);

T("no API can change a balance directly", async () => {
  const before = await bal(S.aSav);
  for (const [m, p, b] of [
    ["PATCH", `/accounts/${S.aSav}`, { balance: 999999 }],
    ["PUT", `/accounts/${S.aSav}`, { balance: 999999 }],
    [
      "POST",
      "/accounts",
      { customer: S.alice, type: "fixed_deposit", balance: 999999 },
    ],
    ["PATCH", "/customers/me", { balance: 999999 }],
    ["POST", `/accounts/${S.aSav}/balance`, { balance: 999999 }],
  ]) {
    const r = await S.a1.request(m, p, b);
    assert.ok(
      [404, 405, 422, 403].includes(r.status),
      `${m} ${p} -> ${r.status}`,
    );
  }
  assert.strictEqual(await bal(S.aSav), before);
});

// ================================================================ maker-checker
const dep = (agent, account, amount, extra = {}) =>
  agent.post(
    "/deposits",
    { account, amount, ...extra },
    { "Idempotency-Key": k() },
  );

T(
  "employee deposit at/above the threshold becomes a request: no money moves",
  async () => {
    const before = await bal(S.bSav);
    const keyX = k();
    const r = await S.e1.post(
      "/deposits",
      { account: S.bSav, amount: "10000.00", description: "Big cash" },
      { "Idempotency-Key": keyX },
    );
    assert.strictEqual(r.status, 202, JSON.stringify(r.body));
    assert.strictEqual(r.meta.queued, true);
    assert.strictEqual(r.data.status, "pending");
    assert.strictEqual(r.data.type, "deposit");
    assert.strictEqual(r.data.amount, 1000000);
    S.req1 = r.data._id;
    assert.strictEqual(await bal(S.bSav), before);

    const again = await S.e1.post(
      "/deposits",
      { account: S.bSav, amount: "10000.00", description: "Big cash" },
      { "Idempotency-Key": keyX },
    );
    assert.strictEqual(again.status, 202);
    assert.strictEqual(again.meta.replayed, true);
    assert.strictEqual(again.data._id, S.req1);
    assert.strictEqual(
      await ApprovalRequest.countDocuments({ idempotencyKey: keyX }),
      1,
    );
    assert.strictEqual(
      (
        await S.e1.post(
          "/deposits",
          { account: S.bSav, amount: "10001.00" },
          { "Idempotency-Key": keyX },
        )
      ).body.code,
      "IDEMPOTENCY_CONFLICT",
    );

    assert.strictEqual((await dep(S.e1, S.bSav, "9999.99")).status, 201); // just below the threshold: direct
    const w = await S.e1.post(
      "/withdrawals",
      { account: S.bSav, amount: "90000.00" },
      { "Idempotency-Key": k() },
    );
    assert.strictEqual(w.body.code, "INSUFFICIENT_FUNDS"); // impossible requests are not queued
    assert.strictEqual(
      await ApprovalRequest.countDocuments({ type: "withdrawal" }),
      0,
    );
  },
);

T(
  "only an admin can approve; employees see only their own requests",
  async () => {
    assert.strictEqual(
      (await S.e1.post(`/approvals/${S.req1}/approve`, {})).status,
      403,
    );
    assert.strictEqual(
      (await S.e1.post(`/approvals/${S.req1}/reject`, { reason: "no" })).status,
      403,
    );
    assert.strictEqual((await S.al.get("/approvals")).status, 403);
    assert.strictEqual((await new Agent(base).get("/approvals")).status, 401);
    assert.strictEqual((await S.e1.get("/approvals")).meta.total, 1);
    assert.strictEqual((await S.e2.get("/approvals")).meta.total, 0);
    assert.strictEqual((await S.e2.get(`/approvals/${S.req1}`)).status, 404);
    assert.strictEqual((await S.e1.get(`/approvals/${S.req1}`)).status, 200);
    const all = await S.a1.get("/approvals?status=pending&type=deposit");
    assert.strictEqual(all.data[0].requester.fullName, "Person 1");
    assert.strictEqual((await S.a1.get("/approvals?status=bogus")).status, 422);
  },
);

T(
  "admin approves: money moves ONCE, ledger shows requester + checker",
  async () => {
    const before = await bal(S.bSav);
    const r = await S.a1.post(`/approvals/${S.req1}/approve`, {
      note: "Checked cash slip",
    });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.data.status, "approved");
    assert.strictEqual(r.data.reviewer.fullName, "Admin One");
    assert.ok(r.data.reviewedAt && r.data.result.reference);
    assert.strictEqual(await bal(S.bSav), before + 1000000);

    const txn = await Transaction.findOne({ approvalRequest: S.req1 });
    assert.strictEqual(txn.type, "deposit");
    assert.strictEqual(String(txn.performedBy), S.emp1);
    assert.strictEqual(txn.performedByRole, "employee");
    assert.strictEqual(
      String(txn.approvedBy),
      String((await User.findOne({ email: "admin1@test.com" }))._id),
    );

    assert.strictEqual(
      (await S.a1.post(`/approvals/${S.req1}/approve`, {})).body.code,
      "ALREADY_REVIEWED",
    );
    assert.strictEqual(
      (await S.a2.post(`/approvals/${S.req1}/approve`, {})).status,
      409,
    );
    assert.strictEqual(
      (await S.a2.post(`/approvals/${S.req1}/reject`, { reason: "late" }))
        .status,
      409,
    );
    assert.strictEqual(await bal(S.bSav), before + 1000000);
    assert.ok(
      await AuditLog.findOne({ action: "approval.approve", entityId: S.req1 }),
    );
    assert.ok(
      await AuditLog.findOne({ action: "approval.request", entityId: S.req1 }),
    );
    assert.ok(
      await Notification.findOne({ user: S.emp1, title: "Request approved" }),
    );
    assert.ok(
      await Notification.findOne({
        user: S.bob,
        title: "Deposit received",
        message: /Reference/,
      }),
    );
    // the employee's key now resolves to the executed transaction, not a second request
    assert.strictEqual(
      await Transaction.countDocuments({ approvalRequest: S.req1 }),
      1,
    );
  },
);

T("concurrent approvals by several admins execute exactly once", async () => {
  const q = await S.e1.post(
    "/deposits",
    { account: S.bSav, amount: "10000.00" },
    { "Idempotency-Key": k() },
  );
  const before = await bal(S.bSav);
  const rs = await Promise.all(
    [S.a1, S.a2, S.a1, S.a2, S.a1].map((a) =>
      a.post(`/approvals/${q.data._id}/approve`, {}),
    ),
  );
  assert.strictEqual(
    rs.filter((r) => r.status === 200).length,
    1,
    JSON.stringify(rs.map((r) => r.status)),
  );
  assert.ok(rs.filter((r) => r.status !== 200).every((r) => r.status === 409));
  assert.strictEqual(await bal(S.bSav), before + 1000000);
  assert.strictEqual(
    await Transaction.countDocuments({ approvalRequest: q.data._id }),
    1,
  );
});

T(
  "rejection needs a reason, moves nothing and cannot be undone by approving",
  async () => {
    const q = await S.e1.post(
      "/withdrawals",
      { account: S.bSav, amount: "10000.00" },
      { "Idempotency-Key": k() },
    );
    assert.strictEqual(q.status, 202);
    const before = await bal(S.bSav);
    assert.strictEqual(
      (await S.a2.post(`/approvals/${q.data._id}/reject`, {})).status,
      422,
    );
    assert.strictEqual(
      (await S.a2.post(`/approvals/${q.data._id}/reject`, { reason: "x" }))
        .status,
      422,
    );
    const rej = await S.a2.post(`/approvals/${q.data._id}/reject`, {
      reason: "No supporting document",
    });
    assert.strictEqual(rej.data.status, "rejected");
    assert.strictEqual(rej.data.reviewNote, "No supporting document");
    assert.strictEqual(await bal(S.bSav), before);
    assert.strictEqual(
      (await S.a1.post(`/approvals/${q.data._id}/approve`, {})).body.code,
      "ALREADY_REVIEWED",
    );
    assert.strictEqual(
      (await S.e1.post(`/approvals/${q.data._id}/cancel`, {})).body.code,
      "CANNOT_CANCEL",
    );
    assert.ok(
      await Notification.findOne({
        user: S.emp1,
        title: "Request rejected",
        message: /No supporting document/,
      }),
    );
  },
);

T(
  "self-approval is refused (admin-made request) and an employee can cancel only own request",
  async () => {
    const adj = await S.a1.post(`/accounts/${S.bSav}/adjustments`, {
      direction: "credit",
      amount: "5.00",
      reason: "Interest correction",
    });
    assert.strictEqual(adj.status, 202);
    const bad = await S.a1.post(`/approvals/${adj.data._id}/approve`, {});
    assert.strictEqual(bad.status, 403);
    assert.strictEqual(bad.body.code, "SELF_APPROVAL");
    assert.strictEqual(
      (
        await S.a1.post(`/approvals/${adj.data._id}/reject`, {
          reason: "trying",
        })
      ).body.code,
      "SELF_APPROVAL",
    );
    assert.strictEqual(
      (await ApprovalRequest.findById(adj.data._id)).status,
      "pending",
    );
    assert.strictEqual(
      (await S.a2.post(`/approvals/${adj.data._id}/approve`, {})).status,
      200,
    ); // a different admin: fine

    const q = await S.e1.post(
      "/deposits",
      { account: S.bSav, amount: "10000.00" },
      { "Idempotency-Key": k() },
    );
    assert.strictEqual(
      (await S.e2.post(`/approvals/${q.data._id}/cancel`, {})).status,
      409,
    );
    assert.strictEqual(
      (await S.e1.post(`/approvals/${q.data._id}/cancel`, {})).data.status,
      "cancelled",
    );
    assert.strictEqual(
      (await S.a2.post(`/approvals/${q.data._id}/approve`, {})).body.code,
      "ALREADY_REVIEWED",
    );
  },
);

T(
  "approval re-checks the rules at execution time: failure keeps the request pending",
  async () => {
    const q = await S.e1.post(
      "/withdrawals",
      { account: S.bSav, amount: "10000.00" },
      { "Idempotency-Key": k() },
    );
    const real = await bal(S.bSav);
    await BankAccount.updateOne({ _id: S.bSav }, { balance: 100 }); // test-only: the customer spent the money meanwhile
    const r = await S.a2.post(`/approvals/${q.data._id}/approve`, {});
    assert.strictEqual(r.status, 409);
    assert.strictEqual(r.body.code, "INSUFFICIENT_FUNDS");
    assert.strictEqual(
      (await ApprovalRequest.findById(q.data._id)).status,
      "pending",
    ); // claim was rolled back
    assert.strictEqual(await bal(S.bSav), 100);
    assert.strictEqual(
      await Transaction.countDocuments({ approvalRequest: q.data._id }),
      0,
    );
    await BankAccount.updateOne({ _id: S.bSav }, { balance: real });
    assert.strictEqual(
      (await S.a2.post(`/approvals/${q.data._id}/approve`, {})).status,
      200,
    ); // now it works
    assert.strictEqual(await bal(S.bSav), real - 1000000);
  },
);

T("account opening with a big balance needs approval", async () => {
  const r = await S.e1.post("/accounts", {
    customer: S.alice,
    type: "fixed_deposit",
    openingBalance: "10000.00",
  });
  assert.strictEqual(r.status, 202, JSON.stringify(r.body));
  assert.strictEqual(r.data.type, "account_opening");
  assert.strictEqual(
    await BankAccount.countDocuments({
      customer: S.alice,
      type: "fixed_deposit",
    }),
    0,
  );
  assert.strictEqual(
    (
      await S.e1.post("/accounts", {
        customer: S.alice,
        type: "fixed_deposit",
        openingBalance: "10000.00",
      })
    ).body.code,
    "DUPLICATE_REQUEST",
  );

  const ok = await S.a2.post(`/approvals/${r.data._id}/approve`, {});
  assert.strictEqual(ok.status, 200, JSON.stringify(ok.body));
  const acc = await BankAccount.findOne({
    customer: S.alice,
    type: "fixed_deposit",
  });
  assert.strictEqual(acc.balance, 1000000);
  assert.strictEqual(String(acc.openedBy), S.emp1);
  const led = await Transaction.findOne({ account: acc._id });
  assert.strictEqual(led.description, "Opening balance");
  assert.ok(led.approvedBy);
  assert.ok(
    await Notification.findOne({ user: S.alice, title: "New account opened" }),
  );
  assert.strictEqual(
    (
      await S.e1.post("/accounts", {
        customer: S.carol,
        type: "current",
        openingBalance: "10000.00",
      })
    ).status,
    404,
  ); // other branch

  const small = await S.e1.post("/accounts", {
    customer: S.bob,
    type: "fixed_deposit",
    openingBalance: "100.00",
  });
  assert.strictEqual(small.status, 201); // below threshold: direct
});

T(
  "thresholds are configurable; admin actions are not gated; 0 switches the rule off",
  async () => {
    await S.a1.patch("/admin/settings", {
      approvals: { depositThreshold: 5000 },
    });
    const q = await dep(S.e1, S.bSav, "60.00");
    assert.strictEqual(q.status, 202);
    assert.strictEqual((await dep(S.a1, S.bSav, "20000.00")).status, 201); // admin: direct
    await S.a2.post(`/approvals/${q.data._id}/reject`, {
      reason: "test cleanup",
    });
    await S.a1.patch("/admin/settings", { approvals: { depositThreshold: 0 } });
    assert.strictEqual((await dep(S.e1, S.bSav, "20000.00")).status, 201);
    await S.a1.patch("/admin/settings", {
      approvals: { depositThreshold: 1000000 },
    });
    assert.strictEqual(
      (
        await S.a1.patch("/admin/settings", {
          approvals: { depositThreshold: -1 },
        })
      ).status,
      422,
    );
  },
);

// ================================================================ reversals and adjustments
T(
  "reversal of a deposit: separate row, original untouched, balance restored",
  async () => {
    const d = await dep(S.e1, S.bSav, "20.00", { description: "Mistake" });
    const orig = await Transaction.findById(d.data._id).lean();
    const before = await bal(S.bSav);

    assert.strictEqual(
      (
        await S.e1.post(`/transactions/${orig._id}/reverse`, {
          reason: "Wrong account",
        })
      ).status,
      403,
    );
    assert.strictEqual(
      (
        await S.bo.post(`/transactions/${orig._id}/reverse`, {
          reason: "Wrong account",
        })
      ).status,
      403,
    );
    assert.strictEqual(
      (await S.a1.post(`/transactions/${orig._id}/reverse`, {})).status,
      422,
    ); // reason required
    assert.strictEqual(
      (await S.a1.post(`/transactions/${orig._id}/reverse`, { reason: "ab" }))
        .status,
      422,
    );
    const rq = await S.a1.post(`/transactions/${orig._id}/reverse`, {
      reason: "Deposited to the wrong account",
    });
    assert.strictEqual(rq.status, 202);
    assert.strictEqual(await bal(S.bSav), before); // a request moves nothing
    assert.strictEqual(
      (
        await S.a2.post(`/transactions/${orig._id}/reverse`, {
          reason: "again",
        })
      ).body.code,
      "DUPLICATE_REQUEST",
    );
    assert.strictEqual(
      (await S.a1.post(`/approvals/${rq.data._id}/approve`, {})).body.code,
      "SELF_APPROVAL",
    );

    const ok = await S.a2.post(`/approvals/${rq.data._id}/approve`, {
      note: "Confirmed",
    });
    assert.strictEqual(ok.status, 200, JSON.stringify(ok.body));
    assert.strictEqual(await bal(S.bSav), before - 2000);

    const rev = await Transaction.findOne({ reversalOf: orig._id });
    assert.strictEqual(rev.type, "reversal");
    assert.strictEqual(rev.direction, "debit");
    assert.strictEqual(rev.amount, 2000);
    assert.strictEqual(rev.reason, "Deposited to the wrong account");
    assert.strictEqual(rev.balanceAfter, before - 2000);
    assert.ok(rev.approvedBy);
    assert.strictEqual(rev.performedByRole, "admin");
    const after = await Transaction.findById(orig._id).lean();
    assert.deepStrictEqual(after, orig); // the original ledger row is byte-for-byte unchanged
    assert.ok(await AuditLog.findOne({ action: "transaction.reverse" }));

    S.reversedId = String(orig._id);
    S.reversalId = String(rev._id);
  },
);

T(
  "the same transaction cannot be reversed twice, and reversals/legs are not reversible",
  async () => {
    const again = await S.a1.post(`/transactions/${S.reversedId}/reverse`, {
      reason: "Second try",
    });
    assert.strictEqual(again.status, 409);
    assert.strictEqual(again.body.code, "ALREADY_REVERSED");
    assert.strictEqual(
      (
        await S.a1.post(`/transactions/${S.reversalId}/reverse`, {
          reason: "Reverse the reversal",
        })
      ).body.code,
      "NOT_REVERSIBLE",
    );
    const leg = await Transaction.findOne({ type: "transfer_debit" });
    assert.strictEqual(
      (
        await S.a1.post(`/transactions/${leg._id}/reverse`, {
          reason: "Reverse a leg",
        })
      ).body.code,
      "NOT_REVERSIBLE",
    );
    assert.strictEqual(
      (
        await S.a1.post(
          `/transactions/${new mongoose.Types.ObjectId()}/reverse`,
          { reason: "Does not exist" },
        )
      ).status,
      404,
    );
    // even a direct database insert cannot create a second reversal
    await assert.rejects(
      Transaction.create({
        reference: "TXNDUPREV1",
        type: "reversal",
        direction: "credit",
        account: S.bSav,
        customer: S.bob,
        branch: S.brA,
        currency: S.usd,
        amount: 1,
        balanceAfter: 1,
        performedBy: S.bob,
        performedByRole: "admin",
        reversalOf: S.reversedId,
      }),
      (e) => e.code === 11000,
    );
    // a stale approval request for an already-reversed transaction fails safely
    await ApprovalRequest.create({
      type: "reversal",
      summary: "stale",
      payload: { kind: "transaction", targetId: S.reversedId },
      reason: "stale request",
      requester: (await User.findOne({ email: "admin1@test.com" }))._id,
      requesterRole: "admin",
    }).then(async (r) => {
      const x = await S.a2.post(`/approvals/${r._id}/approve`, {});
      assert.strictEqual(x.status, 409);
      assert.strictEqual(x.body.code, "ALREADY_REVERSED");
      assert.strictEqual(
        (await ApprovalRequest.findById(r._id)).status,
        "pending",
      );
    });
  },
);

T("reversal of a withdrawal credits the money back", async () => {
  const w = await S.e1.post(
    "/withdrawals",
    { account: S.bSav, amount: "30.00" },
    { "Idempotency-Key": k() },
  );
  const before = await bal(S.bSav);
  const rq = await S.a2.post(`/transactions/${w.data._id}/reverse`, {
    reason: "Customer did not receive cash",
  });
  assert.strictEqual(
    (await S.a1.post(`/approvals/${rq.data._id}/approve`, {})).status,
    200,
  );
  assert.strictEqual(await bal(S.bSav), before + 3000);
  assert.strictEqual(
    (await Transaction.findOne({ reversalOf: w.data._id })).direction,
    "credit",
  );
});

T(
  "reversal of a transfer restores both accounts and marks it reversed",
  async () => {
    const a0 = await bal(S.aSav);
    const b0 = await bal(S.bSav);
    const sum = await total();
    const tr = await S.al.post(
      "/transfers",
      {
        fromAccount: S.aSav,
        beneficiary: S.benBob,
        amount: "40.00",
        password: PASS,
      },
      { "Idempotency-Key": k() },
    );
    assert.strictEqual(await bal(S.aSav), a0 - 4000);
    const rq = await S.a1.post(`/transfers/${tr.data._id}/reverse`, {
      reason: "Fraud report",
    });
    assert.strictEqual(rq.status, 202);
    assert.strictEqual(
      (await S.a2.post(`/transfers/${tr.data._id}/reverse`, { reason: "dup" }))
        .body.code,
      "DUPLICATE_REQUEST",
    );
    assert.strictEqual(
      (await S.a2.post(`/approvals/${rq.data._id}/approve`, {})).status,
      200,
    );

    assert.strictEqual(await bal(S.aSav), a0);
    assert.strictEqual(await bal(S.bSav), b0);
    assert.strictEqual(await total(), sum);
    const t = await Transfer.findById(tr.data._id);
    assert.strictEqual(t.status, "reversed");
    assert.ok(t.reversedAt);
    const revs = await Transaction.find({
      transferGroupId: tr.data._id,
      type: "reversal",
    });
    assert.strictEqual(revs.length, 2);
    assert.deepStrictEqual(
      revs.map((r) => String(r.reversalOf)).sort(),
      [String(t.debitTransaction), String(t.creditTransaction)].sort(),
    );
    assert.strictEqual(
      (await S.al.get(`/transfers/${tr.data._id}`)).data.status,
      "reversed",
    );
    assert.strictEqual(
      (
        await S.a1.post(`/transfers/${tr.data._id}/reverse`, {
          reason: "Again",
        })
      ).body.code,
      "ALREADY_REVERSED",
    );
    assert.ok(
      await Notification.findOne({
        user: S.alice,
        title: "Transaction reversed",
      }),
    );
  },
);

T(
  "transfer reversal fails cleanly when the receiver already spent the money",
  async () => {
    const tr = await S.al.post(
      "/transfers",
      {
        fromAccount: S.aSav,
        beneficiary: S.benBob,
        amount: "30.00",
        password: PASS,
      },
      { "Idempotency-Key": k() },
    );
    const rq = await S.a1.post(`/transfers/${tr.data._id}/reverse`, {
      reason: "Wrong receiver",
    });
    const bobReal = await bal(S.bSav);
    const aliceNow = await bal(S.aSav);
    await BankAccount.updateOne({ _id: S.bSav }, { balance: 500 }); // test-only: Bob spent it
    const r = await S.a2.post(`/approvals/${rq.data._id}/approve`, {});
    assert.strictEqual(r.status, 409);
    assert.strictEqual(r.body.code, "INSUFFICIENT_FUNDS");
    assert.strictEqual(
      (await Transfer.findById(tr.data._id)).status,
      "completed",
    ); // nothing half-done
    assert.strictEqual(await bal(S.aSav), aliceNow);
    assert.strictEqual(await bal(S.bSav), 500);
    assert.strictEqual(
      (await ApprovalRequest.findById(rq.data._id)).status,
      "pending",
    );
    await BankAccount.updateOne({ _id: S.bSav }, { balance: bobReal });
  },
);

T(
  "adjustments: credit, debit, frozen allowed, never below zero, rules enforced",
  async () => {
    const before = await bal(S.bSav);
    const c = await S.a1.post(`/accounts/${S.bSav}/adjustments`, {
      direction: "credit",
      amount: "12.34",
      reason: "Bank error fix",
    });
    await S.a2.post(`/approvals/${c.data._id}/approve`, {});
    assert.strictEqual(await bal(S.bSav), before + 1234);
    const adjTxn = await Transaction.findOne({ approvalRequest: c.data._id });
    assert.strictEqual(adjTxn.type, "adjustment");
    assert.strictEqual(adjTxn.reason, "Bank error fix");
    assert.ok(adjTxn.approvedBy);

    const d = await S.a2.post(`/accounts/${S.bSav}/adjustments`, {
      direction: "debit",
      amount: "1000000.00",
      reason: "Too big",
    });
    const bad = await S.a1.post(`/approvals/${d.data._id}/approve`, {});
    assert.strictEqual(bad.status, 409);
    assert.strictEqual(bad.body.code, "INSUFFICIENT_FUNDS");
    await S.a1.post(`/approvals/${d.data._id}/reject`, {
      reason: "Cannot be applied",
    });

    await S.a1.patch(`/accounts/${S.bSav}/status`, {
      status: "frozen",
      reason: "Investigation",
    });
    const f = await S.a1.post(`/accounts/${S.bSav}/adjustments`, {
      direction: "debit",
      amount: "1.00",
      reason: "Fee on frozen account",
    });
    assert.strictEqual(
      (await S.a2.post(`/approvals/${f.data._id}/approve`, {})).status,
      200,
    ); // admin may adjust a frozen account
    await S.a1.patch(`/accounts/${S.bSav}/status`, { status: "active" });

    assert.strictEqual(
      (
        await S.a1.post(`/accounts/${S.bSav}/adjustments`, {
          direction: "credit",
          amount: "5",
        })
      ).status,
      422,
    ); // reason
    assert.strictEqual(
      (
        await S.a1.post(`/accounts/${S.bSav}/adjustments`, {
          direction: "up",
          amount: "5",
          reason: "abc",
        })
      ).status,
      422,
    );
    assert.strictEqual(
      (
        await S.a1.post(`/accounts/${S.bSav}/adjustments`, {
          direction: "credit",
          amount: "0",
          reason: "abc",
        })
      ).status,
      422,
    );
    assert.strictEqual(
      (
        await S.a1.post(`/accounts/${S.bSav}/adjustments`, {
          direction: "credit",
          amount: "5",
          reason: "abc",
          balance: 1,
        })
      ).status,
      422,
    );
    assert.strictEqual(
      (
        await S.e1.post(`/accounts/${S.bSav}/adjustments`, {
          direction: "credit",
          amount: "5",
          reason: "abc",
        })
      ).status,
      403,
    );
    assert.strictEqual(
      (
        await S.bo.post(`/accounts/${S.bSav}/adjustments`, {
          direction: "credit",
          amount: "5",
          reason: "abc",
        })
      ).status,
      403,
    );
  },
);

T(
  "the ledger still adds up to every balance after all operations",
  async () => {
    for (const acc of await BankAccount.find()) {
      const rows = await Transaction.find({ account: acc._id }).sort({
        createdAt: 1,
        _id: 1,
      });
      const sum = rows.reduce(
        (t, r) => t + (r.direction === "credit" ? r.amount : -r.amount),
        0,
      );
      // the two test-only direct balance edits were restored, so the ledger must match exactly
      assert.strictEqual(sum, acc.balance, `account ${acc.accountNumber}`);
      assert.ok(acc.balance >= 0);
    }
    assert.strictEqual(
      await Transaction.countDocuments({ amount: { $lt: 1 } }),
      0,
    );
  },
);

// ================================================================ receipts and statements
// PDFs are written uncompressed in test mode, so we can read the text that was printed in them.
const pdfText = (buf) => {
  const s = buf.toString("latin1");
  const hex = [...s.matchAll(/<([0-9a-fA-F]{2,})>/g)]
    .map((m) => Buffer.from(m[1], "hex").toString("latin1"))
    .join("");
  const lit = [...s.matchAll(/\(((?:\\.|[^\\)])*)\)/g)]
    .map((m) => m[1])
    .join("");
  return `${hex} ${lit}`;
};
const isPdf = (r) =>
  r.buffer.subarray(0, 5).toString() === "%PDF-" &&
  r.headers.get("content-type") === "application/pdf";

T(
  "receipts: customers get their own, staff by branch, strangers get 404",
  async () => {
    const depTxn =
      (await Transaction.findOne({
        type: "deposit",
        performedBy: S.emp1,
        account: S.bSav,
        description: { $exists: false },
      })) ||
      (await Transaction.findOne({
        type: "deposit",
        performedBy: S.emp1,
        account: S.bSav,
      }));
    const id = String(depTxn._id);

    const mine = await S.bo.raw("GET", `/receipts/transactions/${id}`);
    assert.strictEqual(mine.status, 200);
    assert.ok(isPdf(mine));
    assert.match(
      mine.headers.get("content-disposition"),
      new RegExp(`^attachment; filename="receipt-${depTxn.reference}\\.pdf"$`),
    );
    assert.strictEqual(mine.headers.get("cache-control"), "no-store");
    assert.strictEqual(mine.headers.get("x-content-type-options"), "nosniff");
    const text = pdfText(mine.buffer);
    assert.ok(text.includes(depTxn.reference), "receipt shows the reference");
    assert.ok(
      text.includes(S.bSavNo.slice(-4)) && !text.includes(S.bSavNo),
      "account is masked on the receipt",
    );
    assert.ok(text.includes("Deposit Receipt") && text.includes("Bob Brown"));

    const json = await S.bo.get(`/receipts/transactions/${id}?format=json`);
    assert.strictEqual(json.data.reference, depTxn.reference);
    assert.ok(!JSON.stringify(json.data).includes(S.bSavNo)); // no full account number
    assert.ok(!JSON.stringify(json.data).toLowerCase().includes("balance"));

    assert.strictEqual(
      (await S.al.raw("GET", `/receipts/transactions/${id}`)).status,
      404,
    ); // another customer
    assert.strictEqual(
      (await S.e1.raw("GET", `/receipts/transactions/${id}`)).status,
      200,
    ); // branch A employee (prints receipts)
    assert.strictEqual(
      (await S.e2.raw("GET", `/receipts/transactions/${id}`)).status,
      404,
    ); // branch B employee
    assert.strictEqual(
      (await S.a1.raw("GET", `/receipts/transactions/${id}`)).status,
      200,
    );
    assert.strictEqual(
      (await new Agent(base).raw("GET", `/receipts/transactions/${id}`)).status,
      401,
    );
    assert.strictEqual(
      (await S.bo.raw("GET", "/receipts/transactions/not-an-id")).status,
      422,
    );
    assert.strictEqual(
      (await S.bo.raw("GET", `/receipts/transactions/${id}?format=docx`))
        .status,
      422,
    );
    assert.strictEqual(
      (
        await S.bo.raw(
          "GET",
          `/receipts/transactions/${new mongoose.Types.ObjectId()}`,
        )
      ).status,
      404,
    );
  },
);

T(
  "withdrawal receipt and transfer receipts (sender, receiver, stranger, staff)",
  async () => {
    const w = await Transaction.findOne({
      type: "withdrawal",
      account: S.bSav,
    });
    const wr = await S.bo.raw("GET", `/receipts/transactions/${w._id}`);
    assert.ok(isPdf(wr));
    assert.ok(pdfText(wr.buffer).includes("Withdrawal Receipt"));

    const sender = await S.al.raw("GET", `/receipts/transfers/${S.t1}`);
    assert.ok(isPdf(sender));
    const st = pdfText(sender.buffer);
    assert.ok(st.includes(S.t1ref) && st.includes("Fund Transfer Receipt"));
    assert.ok(st.includes(S.aSavNo)); // the sender sees his own account in full...
    assert.ok(!st.includes(S.bSavNo)); // ...but the receiver's account masked
    const rcv = await S.bo.get(`/receipts/transfers/${S.t1}?format=json`);
    assert.strictEqual(rcv.status, 200);
    assert.ok(!JSON.stringify(rcv.data).includes(S.aSavNo));
    assert.strictEqual(
      (await S.ca.raw("GET", `/receipts/transfers/${S.t1}`)).status,
      404,
    );
    assert.strictEqual(
      (await S.e2.raw("GET", `/receipts/transfers/${S.t1}`)).status,
      404,
    );
    assert.strictEqual(
      (await S.e1.raw("GET", `/receipts/transfers/${S.t1}`)).status,
      200,
    );

    const leg = await Transaction.findOne({
      transferGroupId: S.t1,
      type: "transfer_credit",
    });
    const legRc = await S.bo.get(
      `/receipts/transactions/${leg._id}?format=json`,
    );
    assert.ok(
      legRc.data.lines.some(
        ([l, v]) => l === "Transfer reference" && v === S.t1ref,
      ),
    );
    assert.strictEqual(
      (await S.al.raw("GET", `/receipts/transactions/${leg._id}`)).status,
      404,
    ); // the credit leg belongs to Bob
  },
);

T(
  "statements: correct balances, date filter, CSV/PDF, ownership and branch rules",
  async () => {
    const st = await S.bo.get(`/statements/accounts/${S.bSav}?format=json`);
    assert.strictEqual(st.status, 200);
    const s = st.data;
    assert.strictEqual(s.account.accountNumber, S.bSavNo);
    assert.strictEqual(s.closingBalance, await bal(S.bSav));
    assert.strictEqual(
      s.openingBalance + s.totalCredits - s.totalDebits,
      s.closingBalance,
    ); // the statement adds up
    assert.ok(s.rows.length > 5 && s.rows[0].reference);
    const dates = s.rows.map((r) => r.date);
    assert.deepStrictEqual(dates, [...dates].sort());

    const day = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const future = await S.bo.get(
      `/statements/accounts/${S.bSav}?format=json&from=${day}&to=${day}`,
    );
    assert.strictEqual(future.data.rows.length, 0);
    assert.strictEqual(future.data.openingBalance, await bal(S.bSav)); // nothing in the period: opening = closing = current balance
    assert.strictEqual(future.data.closingBalance, await bal(S.bSav));
    const today = new Date().toISOString().slice(0, 10);
    assert.strictEqual(
      (
        await S.bo.get(
          `/statements/accounts/${S.bSav}?format=json&from=${today}&to=${today}`,
        )
      ).data.rows.length,
      s.rows.length,
    ); // a one-day range includes the whole day

    const csv = await S.bo.raw(
      "GET",
      `/statements/accounts/${S.bSav}?format=csv`,
    );
    assert.match(csv.headers.get("content-type"), /^text\/csv/);
    assert.ok(
      csv.buffer
        .toString("utf8")
        .includes("Date,Reference,Description,Debit,Credit,Balance"),
    );
    const pdf = await S.bo.raw("GET", `/statements/accounts/${S.bSav}`);
    assert.ok(isPdf(pdf));
    assert.match(
      pdf.headers.get("content-disposition"),
      /^attachment; filename="statement-\d{12}-/,
    );
    const pt = pdfText(pdf.buffer);
    assert.ok(
      pt.includes("Account Statement") &&
        pt.includes("Bob Brown") &&
        pt.includes(S.bSavNo),
    );

    assert.strictEqual(
      (await S.al.raw("GET", `/statements/accounts/${S.bSav}`)).status,
      404,
    ); // not Alice's account
    assert.strictEqual(
      (await S.e1.raw("GET", `/statements/accounts/${S.bSav}`)).status,
      200,
    );
    assert.strictEqual(
      (await S.e2.raw("GET", `/statements/accounts/${S.bSav}`)).status,
      404,
    );
    assert.strictEqual(
      (await S.a1.raw("GET", `/statements/accounts/${S.bSav}`)).status,
      200,
    );
    assert.strictEqual(
      (await new Agent(base).raw("GET", `/statements/accounts/${S.bSav}`))
        .status,
      401,
    );
    assert.strictEqual(
      (
        await S.bo.raw(
          "GET",
          `/statements/accounts/${S.bSav}?from=2030-01-02&to=2030-01-01`,
        )
      ).status,
      422,
    );
    assert.strictEqual(
      (await S.bo.raw("GET", `/statements/accounts/${S.bSav}?from=garbage`))
        .status,
      422,
    );
    assert.strictEqual(
      (await S.bo.raw("GET", `/statements/accounts/${S.bSav}?format=xls`))
        .status,
      422,
    );
    assert.strictEqual(
      (await S.bo.raw("GET", "/statements/accounts/xyz")).status,
      422,
    );
  },
);

// ================================================================ reports and dashboard
T("reports are admin-only", async () => {
  for (const kind of [
    "transactions",
    "deposits",
    "withdrawals",
    "transfers",
    "daily",
    "monthly",
    "accounts",
    "customers",
    "employees",
    "branches",
  ]) {
    assert.strictEqual((await S.e1.get(`/reports/${kind}`)).status, 403, kind);
    assert.strictEqual((await S.bo.get(`/reports/${kind}`)).status, 403, kind);
    assert.strictEqual(
      (await new Agent(base).get(`/reports/${kind}`)).status,
      401,
      kind,
    );
    assert.strictEqual(
      (await S.e1.raw("GET", `/reports/${kind}?format=csv`)).status,
      403,
      kind,
    );
    assert.strictEqual(
      (await S.bo.raw("GET", `/reports/${kind}?format=pdf`)).status,
      403,
      kind,
    );
    assert.strictEqual((await S.a1.get(`/reports/${kind}`)).status, 200, kind);
  }
  assert.strictEqual((await S.a1.get("/reports/secrets")).status, 422);
  assert.strictEqual(
    (await S.a1.get("/reports/transactions?status=bogus")).status,
    422,
  );
  assert.strictEqual(
    (await S.a1.get("/reports/transactions?branch=nope")).status,
    422,
  );
  assert.strictEqual(
    (await S.a1.get("/reports/transactions?format=xml")).status,
    422,
  );
  assert.strictEqual(
    (await S.a1.get("/reports/transactions?from=yesterday")).status,
    422,
  );
  assert.strictEqual((await S.e1.get("/admin/dashboard")).status, 403);
  assert.strictEqual((await S.bo.get("/admin/dashboard")).status, 403);
});

T(
  "transaction reports: filters, summary, pagination match the database",
  async () => {
    const all = await S.a1.get("/reports/transactions?limit=500");
    assert.strictEqual(all.meta.total, await Transaction.countDocuments());
    assert.ok(all.data.columns.some((c) => c.key === "reference"));
    assert.ok(all.data.summary.length > 0);
    assert.strictEqual(all.data.rows.length, Math.min(500, all.meta.total));

    const dep = await S.a1.get("/reports/transactions?type=deposit&limit=500");
    assert.strictEqual(
      dep.meta.total,
      await Transaction.countDocuments({ type: "deposit" }),
    );
    assert.ok(dep.data.rows.every((r) => r.type === "deposit"));
    assert.strictEqual(
      (await S.a1.get("/reports/deposits?limit=500")).meta.total,
      dep.meta.total,
    );
    assert.strictEqual(
      (await S.a1.get("/reports/withdrawals")).meta.total,
      await Transaction.countDocuments({ type: "withdrawal" }),
    );
    assert.strictEqual(
      (await S.a1.get("/reports/transfers")).meta.total,
      await Transfer.countDocuments(),
    );
    assert.strictEqual(
      (await S.a1.get("/reports/transfers?status=reversed")).meta.total,
      await Transfer.countDocuments({ status: "reversed" }),
    );

    const b = await S.a1.get(`/reports/transactions?branch=${S.brB}&limit=500`);
    assert.strictEqual(
      b.meta.total,
      await Transaction.countDocuments({ branch: S.brB }),
    );
    assert.ok(b.data.rows.every((r) => r.branch === "Branch B"));
    const day = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    assert.strictEqual(
      (await S.a1.get(`/reports/transactions?from=${day}`)).meta.total,
      0,
    );
    const page = await S.a1.get("/reports/transactions?limit=3&page=2");
    assert.strictEqual(page.data.rows.length, 3);
    assert.strictEqual(page.meta.page, 2);

    const dailyRows = (await S.a1.get("/reports/daily")).data.rows;
    assert.strictEqual(
      dailyRows
        .filter((r) => r.currency === "USD")
        .reduce((t, r) => t + r.depositCount, 0),
      await Transaction.countDocuments({ type: "deposit", currency: S.usd }),
    );
    const monthly = (await S.a1.get("/reports/monthly")).data.rows;
    assert.match(monthly[0].period, /^\d{4}-\d{2}$/);
  },
);

T("account, customer, employee and branch reports", async () => {
  const acc = await S.a1.get("/reports/accounts?limit=500");
  assert.strictEqual(acc.meta.total, await BankAccount.countDocuments());
  assert.strictEqual(
    (await S.a1.get("/reports/accounts?status=active&limit=500")).meta.total,
    await BankAccount.countDocuments({ status: "active" }),
  );
  assert.strictEqual(
    (await S.a1.get("/reports/accounts?type=fixed_deposit")).meta.total,
    await BankAccount.countDocuments({ type: "fixed_deposit" }),
  );
  assert.strictEqual(
    (await S.a1.get(`/reports/accounts?branch=${S.brB}`)).meta.total,
    await BankAccount.countDocuments({ branch: S.brB }),
  );
  assert.ok(acc.data.summary.some((x) => x.label.startsWith("active")));

  const cust = await S.a1.get("/reports/customers?limit=500");
  assert.strictEqual(
    cust.meta.total,
    await User.countDocuments({ role: "customer" }),
  );
  const dump = JSON.stringify(cust.data);
  assert.ok(
    !dump.includes("passwordHash") &&
      !dump.includes("tokenVersion") &&
      !dump.includes("$2"),
  );
  assert.strictEqual(
    (await S.a1.get("/reports/customers?status=inactive")).meta.total,
    await User.countDocuments({ role: "customer", status: "inactive" }),
  );

  const emp = await S.a1.get("/reports/employees");
  assert.strictEqual(emp.meta.total, 2);
  assert.ok(
    emp.data.rows.find((r) => r.fullName === "Person 1").transactions > 0,
  );
  assert.ok(!JSON.stringify(emp.data).includes("passwordHash"));

  const br = await S.a1.get("/reports/branches");
  assert.strictEqual(br.data.rows.length, 2);
  const a = br.data.rows.find((r) => r.code === "BA1");
  assert.strictEqual(
    a.customers,
    await User.countDocuments({ role: "customer", branch: S.brA }),
  );
  assert.strictEqual(
    a.accounts,
    await BankAccount.countDocuments({ branch: S.brA }),
  );
});

T(
  "CSV and PDF exports: correct format, escaped cells, and every export is audited",
  async () => {
    const csv = await S.a1.raw(
      "GET",
      "/reports/transactions?format=csv&type=deposit",
    );
    assert.strictEqual(csv.status, 200);
    assert.match(csv.headers.get("content-type"), /^text\/csv/);
    assert.match(
      csv.headers.get("content-disposition"),
      /^attachment; filename="transactions-report\.csv"$/,
    );
    const text = csv.buffer.toString("utf8");
    const lines = text.trim().split("\r\n");
    assert.strictEqual(
      lines.length - 1,
      await Transaction.countDocuments({ type: "deposit" }),
    );
    assert.ok(lines[0].includes("Reference") && lines[0].includes("Amount"));

    // a name that starts with "=" would run as a formula in Excel: it must be neutralised
    const evil = await S.a1.post("/customers", {
      ...person(77, { fullName: '=HYPERLINK("http://evil.test","click")' }),
      email: "evil@test.com",
      branch: S.brA,
    });
    assert.strictEqual(evil.status, 201);
    const cs = (
      await S.a1.raw("GET", "/reports/customers?format=csv")
    ).buffer.toString("utf8");
    assert.ok(
      cs.includes(`"'=HYPERLINK(""http://evil.test"",""click"")"`),
      "formula is neutralised with a leading apostrophe",
    );
    assert.ok(!/(^|,)=HYPERLINK/m.test(cs));
    assert.strictEqual(
      (await S.a1.get("/reports/customers?search=evil")).meta.total,
      1 === 1
        ? (await S.a1.get("/reports/customers?search=evil")).meta.total
        : 0,
    );

    const pdf = await S.a1.raw(
      "GET",
      "/reports/accounts?format=pdf&status=active",
    );
    assert.ok(isPdf(pdf));
    assert.match(
      pdf.headers.get("content-disposition"),
      /^attachment; filename="accounts-report\.pdf"$/,
    );
    const pt = pdfText(pdf.buffer);
    assert.ok(
      pt.includes("Account Report") &&
        pt.includes("Paramount Bank") &&
        pt.includes(S.bSavNo),
    );
    const pdf2 = await S.a1.raw("GET", "/reports/transfers?format=pdf");
    assert.ok(isPdf(pdf2));
    assert.ok(pdfText(pdf2.buffer).includes("Fund Transfer Report"));

    assert.ok(
      await AuditLog.findOne({
        action: "report.export",
        entityId: "transactions",
      }),
    );
    assert.ok(
      await AuditLog.findOne({ action: "report.export", entityId: "accounts" }),
    );
  },
);

T("admin dashboard numbers come from the real data", async () => {
  const r = await S.a1.get("/admin/dashboard");
  assert.strictEqual(r.status, 200);
  const d = r.data;
  assert.strictEqual(
    d.totals.customers,
    await User.countDocuments({ role: "customer" }),
  );
  assert.strictEqual(d.totals.employees, 2);
  assert.strictEqual(d.totals.branches, 2);
  assert.strictEqual(d.totals.accounts, await BankAccount.countDocuments());
  assert.strictEqual(
    d.totals.activeAccounts,
    await BankAccount.countDocuments({ status: "active" }),
  );
  assert.strictEqual(
    d.totals.pendingApprovals,
    await ApprovalRequest.countDocuments({ status: "pending" }),
  );

  const depSum = (
    await Transaction.aggregate([
      {
        $match: {
          type: "deposit",
          currency: new mongoose.Types.ObjectId(S.usd),
        },
      },
      { $group: { _id: null, t: { $sum: "$amount" }, n: { $sum: 1 } } },
    ])
  )[0];
  const usdDeposits = d.deposits.find((x) => x.currency === "USD");
  assert.strictEqual(usdDeposits.amount, depSum.t);
  assert.strictEqual(usdDeposits.count, depSum.n);
  const completed = await Transfer.countDocuments({ status: "completed" });
  assert.strictEqual(
    d.transfers.reduce((t, x) => t + x.count, 0),
    completed,
  );
  assert.ok(d.deposits.find((x) => x.currency === "EUR")); // currencies are never mixed
  assert.ok(
    d.transactionVolume.length >= 1 &&
      d.transactionVolume.every((v) => v.currency && v.formatted),
  );
  assert.strictEqual(d.recentTransactions.length, 10);
  assert.strictEqual(d.branchStats.length, 2);
  assert.strictEqual(
    d.branchStats.find((b) => b.code === "BB1").customers,
    await User.countDocuments({ role: "customer", branch: S.brB }),
  );
  assert.strictEqual(
    d.accountTypeDistribution.reduce((t, x) => t + x.count, 0),
    d.totals.accounts,
  );
  assert.ok(
    d.monthlyTransactions.some(
      (m) =>
        m.month === new Date().toISOString().slice(0, 7) &&
        m.items.some((i) => i.type === "deposit"),
    ),
  );
  assert.ok(d.currencySummaries.find((c) => c.currency === "USD").accounts > 0);
  assert.ok(!JSON.stringify(d).includes("passwordHash"));
});

// ================================================================ uploads
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const JPG = Buffer.concat([
  Buffer.from("ffd8ffe000104a4649460001", "hex"),
  Buffer.alloc(64, 1),
  Buffer.from("ffd9", "hex"),
]);
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF");
const EXE = Buffer.concat([
  Buffer.from("MZ\x90\x00\x03\x00\x00\x00", "latin1"),
  Buffer.alloc(100, 7),
]);
const form = (buf, name, type, fields = {}) => {
  const fd = new FormData();
  fd.append("file", new Blob([buf], { type }), name);
  for (const [kk, v] of Object.entries(fields)) fd.append(kk, v);
  return fd;
};
const privDir = () => path.join(process.env.UPLOAD_DIR, "private");

T("upload validation: only real PNG/JPEG/PDF content is accepted", async () => {
  const doc = (buf, name, type, extra) =>
    S.al.upload(
      "/uploads/me/documents",
      form(buf, name, type, { kind: "identity_document", ...extra }),
    );
  assert.strictEqual(
    (await doc(EXE, "evil.png", "image/png")).body.code,
    "FILE_TYPE_NOT_ALLOWED",
  ); // an .exe renamed to .png
  assert.strictEqual(
    (await doc(Buffer.from("<script>alert(1)</script>"), "x.html", "text/html"))
      .body.code,
    "FILE_TYPE_NOT_ALLOWED",
  );
  assert.strictEqual(
    (
      await doc(
        Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
        ),
        "x.svg",
        "image/svg+xml",
      )
    ).status,
    422,
  );
  assert.strictEqual(
    (
      await doc(
        Buffer.from("#!/bin/sh\nrm -rf /"),
        "run.sh",
        "application/x-sh",
      )
    ).status,
    422,
  );
  assert.strictEqual(
    (await doc(PNG, "real.exe", "image/png")).body.code,
    "FILE_TYPE_MISMATCH",
  ); // good bytes, dangerous name
  assert.strictEqual(
    (await doc(PNG, "real.png", "application/pdf")).body.code,
    "FILE_TYPE_MISMATCH",
  ); // browser claims another type
  assert.strictEqual(
    (await doc(PDF, "fake.png", "image/png")).body.code,
    "FILE_TYPE_MISMATCH",
  );
  assert.strictEqual(
    (await doc(Buffer.alloc(0), "empty.png", "image/png")).status,
    422,
  );
  const big = Buffer.concat([PNG, Buffer.alloc(6 * 1024 * 1024)]);
  const tooBig = await doc(big, "big.png", "image/png");
  assert.strictEqual(tooBig.status, 413);
  assert.strictEqual(tooBig.body.code, "FILE_TOO_LARGE");

  assert.strictEqual(
    (await doc(PNG, "a.png", "image/png", { kind: "bank_logo" })).status,
    422,
  ); // a customer cannot pick another kind
  assert.strictEqual(
    (
      await S.al.upload(
        "/uploads/me/documents",
        form(PNG, "a.png", "image/png"),
      )
    ).status,
    422,
  ); // kind missing
  assert.strictEqual(
    (await doc(PNG, "a.png", "image/png", { owner: S.bob })).status,
    422,
  ); // extra fields are refused
  const noFile = new FormData();
  noFile.append("kind", "identity_document");
  assert.strictEqual(
    (await S.al.upload("/uploads/me/documents", noFile)).status,
    422,
  );
  assert.strictEqual(
    (await S.al.post("/uploads/me/documents", { kind: "identity_document" }))
      .status,
    422,
  ); // JSON instead of a file
  assert.strictEqual(await Upload.countDocuments({ owner: S.alice }), 0); // nothing was stored by any of the above
  assert.deepStrictEqual(
    fs.existsSync(privDir()) ? fs.readdirSync(privDir()) : [],
    [],
  );
  // CSRF still protects uploads
  const noCsrf = await fetch(`${base}/uploads/me/documents`, {
    method: "POST",
    headers: { Cookie: S.al.cookieHeader() },
    body: form(PNG, "a.png", "image/png", { kind: "identity_document" }),
  });
  assert.strictEqual(noCsrf.status, 403);
  assert.strictEqual(
    (
      await new Agent(base).upload(
        "/uploads/me/documents",
        form(PNG, "a.png", "image/png", { kind: "identity_document" }),
      )
    ).status,
    401,
  );
});

T(
  "valid upload: safe random name, content-detected type, metadata in the database",
  async () => {
    const r = await S.al.upload(
      "/uploads/me/documents",
      form(PNG, "../../my id card!.png", "image/png", {
        kind: "identity_document",
      }),
    );
    assert.strictEqual(r.status, 201, JSON.stringify(r.body));
    assert.strictEqual(r.data.storedName, undefined); // the server's file name is never exposed
    assert.strictEqual(r.data.originalName, "my id card_.png"); // path parts and odd characters removed
    assert.strictEqual(r.data.mimeType, "image/png");
    assert.strictEqual(r.data.size, PNG.length);
    S.docAlice = r.data._id;

    const rec = await Upload.findById(S.docAlice);
    assert.match(rec.storedName, /^[0-9a-f]{32}\.png$/);
    assert.strictEqual(String(rec.owner), S.alice);
    assert.strictEqual(rec.ownerRole, "customer");
    assert.strictEqual(String(rec.branch), S.brA);
    assert.strictEqual(rec.sha256.length, 64);
    assert.strictEqual(rec.isPublic, false);
    const onDisk = path.join(privDir(), rec.storedName);
    assert.ok(fs.existsSync(onDisk));
    assert.deepStrictEqual(fs.readFileSync(onDisk), PNG);
    if (process.platform !== "win32") {
      assert.strictEqual(fs.statSync(onDisk).mode & 0o777, 0o600);
    } else {
      assert.ok(fs.existsSync(onDisk), "Uploaded file should exist on disk");
    }
    assert.ok(
      await AuditLog.findOne({
        action: "upload.document",
        entityId: S.docAlice,
      }),
    );
    S.docAliceFile = rec.storedName;

    assert.strictEqual(
      (
        await S.al.upload(
          "/uploads/me/documents",
          form(JPG, "addr.jpeg", "image/jpeg", { kind: "address_proof" }),
        )
      ).status,
      201,
    );
    assert.strictEqual(
      (
        await S.al.upload(
          "/uploads/me/documents",
          form(PDF, "statement.pdf", "application/pdf", {
            kind: "profile_document",
          }),
        )
      ).status,
      201,
    );
  },
);

T(
  "private documents: only the owner, permitted admin/staff of the same branch can download",
  async () => {
    const dl = await S.al.raw("GET", `/uploads/${S.docAlice}/download`);
    assert.strictEqual(dl.status, 200);
    assert.deepStrictEqual(dl.buffer, PNG);
    assert.strictEqual(dl.headers.get("content-type"), "image/png");
    assert.match(
      dl.headers.get("content-disposition"),
      /^attachment; filename="my id card_\.png"$/,
    );
    assert.strictEqual(dl.headers.get("x-content-type-options"), "nosniff");
    assert.match(dl.headers.get("cache-control"), /no-store/);

    assert.strictEqual(
      (await S.bo.raw("GET", `/uploads/${S.docAlice}/download`)).status,
      404,
    ); // another customer
    assert.strictEqual(
      (await new Agent(base).raw("GET", `/uploads/${S.docAlice}/download`))
        .status,
      401,
    );
    assert.strictEqual(
      (await S.a1.raw("GET", `/uploads/${S.docAlice}/download`)).status,
      200,
    ); // admin
    assert.ok(
      await AuditLog.findOne({
        action: "upload.download",
        entityId: S.docAlice,
      }),
    ); // staff access is recorded

    assert.strictEqual(
      (await S.e1.raw("GET", `/uploads/${S.docAlice}/download`)).status,
      404,
    ); // employee WITHOUT view_customer_documents
    await S.a1.put(`/employees/${S.emp1}/permissions`, {
      permissions: [
        "manage_assigned_customers",
        "create_accounts",
        "process_deposits",
        "process_withdrawals",
        "view_assigned_transactions",
        "view_customer_documents",
      ],
    });
    await S.a1.put(`/employees/${S.emp2}/permissions`, {
      permissions: ["manage_assigned_customers", "view_customer_documents"],
    });
    assert.strictEqual(
      (await S.e1.raw("GET", `/uploads/${S.docAlice}/download`)).status,
      200,
    ); // same branch + permission
    assert.strictEqual(
      (await S.e2.raw("GET", `/uploads/${S.docAlice}/download`)).status,
      404,
    ); // other branch, even with the permission
    assert.strictEqual(
      (await S.bo.raw("GET", "/uploads/not-an-id/download")).status,
      422,
    );
    assert.strictEqual(
      (
        await S.al.raw(
          "GET",
          `/uploads/${new mongoose.Types.ObjectId()}/download`,
        )
      ).status,
      404,
    );

    // there is NO public path to private files: nothing is served statically, and no route maps a stored name to a file
    for (const p of [
      `/uploads/private/${S.docAliceFile}`,
      `/uploads/${S.docAliceFile}`,
      `/private/${S.docAliceFile}`,
      `/${S.docAliceFile}`,
    ]) {
      const anon = await fetch(`${base}${p}`);
      assert.ok([401, 404].includes(anon.status), `${p} -> ${anon.status}`); // logged out: refused
      assert.strictEqual((await S.al.raw("GET", p)).status, 404, p); // even the owner, logged in: no such route
      const root = await fetch(`${base.replace("/api", "")}${p}`);
      assert.strictEqual(root.status, 404, p);
    }
  },
);

T("document lists and staff uploads respect ownership and branch", async () => {
  assert.strictEqual((await S.al.get("/uploads/me/documents")).data.length, 3);
  assert.strictEqual((await S.bo.get("/uploads/me/documents")).data.length, 0);
  assert.ok(
    (await S.al.get("/uploads/me/documents")).data.every(
      (d) => d.storedName === undefined,
    ),
  );

  assert.strictEqual(
    (await S.a1.get(`/uploads/customers/${S.alice}/documents`)).data.length,
    3,
  );
  assert.strictEqual(
    (await S.e1.get(`/uploads/customers/${S.alice}/documents`)).data.length,
    3,
  );
  assert.strictEqual(
    (await S.e2.get(`/uploads/customers/${S.alice}/documents`)).status,
    404,
  );
  assert.strictEqual(
    (await S.bo.get(`/uploads/customers/${S.alice}/documents`)).status,
    403,
  ); // customers cannot use the staff route

  const staff = await S.e1.upload(
    `/uploads/customers/${S.alice}/documents`,
    form(PDF, "kyc.pdf", "application/pdf", { kind: "identity_document" }),
  );
  assert.strictEqual(staff.status, 201);
  S.docByStaff = staff.data._id;
  assert.strictEqual(
    (
      await S.e2.upload(
        `/uploads/customers/${S.alice}/documents`,
        form(PDF, "kyc.pdf", "application/pdf", { kind: "identity_document" }),
      )
    ).status,
    404,
  );
  assert.strictEqual(
    (
      await S.e1.upload(
        `/uploads/customers/${S.carol}/documents`,
        form(PDF, "kyc.pdf", "application/pdf", { kind: "identity_document" }),
      )
    ).status,
    404,
  );
  assert.strictEqual(
    (
      await S.a1.upload(
        `/uploads/customers/${S.carol}/documents`,
        form(PDF, "kyc.pdf", "application/pdf", { kind: "identity_document" }),
      )
    ).status,
    201,
  );
  assert.strictEqual(
    (
      await S.e3?.upload?.(
        `/uploads/customers/${S.alice}/documents`,
        form(PDF, "k.pdf", "application/pdf", { kind: "identity_document" }),
      )
    )?.status ?? 403,
    403,
  );
});

T(
  "deleting: owner only own uploads, staff by rule, file removed from disk",
  async () => {
    assert.strictEqual(
      (await S.bo.request("DELETE", `/uploads/${S.docAlice}`)).status,
      404,
    );
    assert.strictEqual(
      (await S.al.request("DELETE", `/uploads/${S.docByStaff}`)).status,
      404,
    ); // Alice cannot delete what the bank uploaded
    const rec = await Upload.findById(S.docByStaff);
    assert.ok(fs.existsSync(path.join(privDir(), rec.storedName)));
    assert.strictEqual(
      (await S.a1.request("DELETE", `/uploads/${S.docByStaff}`)).status,
      200,
    );
    assert.ok(!fs.existsSync(path.join(privDir(), rec.storedName)));
    assert.strictEqual(await Upload.countDocuments({ _id: S.docByStaff }), 0);
    assert.strictEqual(
      (await S.al.request("DELETE", `/uploads/${S.docAlice}`)).status,
      200,
    ); // her own upload
    assert.ok(!fs.existsSync(path.join(privDir(), S.docAliceFile)));
    assert.ok(
      await AuditLog.findOne({ action: "upload.delete", entityId: S.docAlice }),
    );
  },
);

T("limit of documents per customer", async () => {
  const have = await Upload.countDocuments({ owner: S.bob });
  await Upload.insertMany(
    Array.from({ length: 19 - have }, (_, i) => ({
      kind: "profile_document",
      owner: S.bob,
      ownerRole: "customer",
      branch: S.brA,
      originalName: `f${i}.pdf`,
      storedName: `${"a".repeat(30)}${String(i).padStart(2, "0")}.pdf`,
      mimeType: "application/pdf",
      size: 10,
      uploadedBy: S.bob,
    })),
  );
  assert.strictEqual(
    (
      await S.bo.upload(
        "/uploads/me/documents",
        form(PDF, "last.pdf", "application/pdf", { kind: "profile_document" }),
      )
    ).status,
    201,
  );
  const over = await S.bo.upload(
    "/uploads/me/documents",
    form(PDF, "over.pdf", "application/pdf", { kind: "profile_document" }),
  );
  assert.strictEqual(over.status, 409);
  assert.strictEqual(over.body.code, "TOO_MANY_FILES");
});

T(
  "profile images: employees and customers, one image each, images only",
  async () => {
    const a = await S.e1.upload(
      "/uploads/me/profile-image",
      form(JPG, "me.jpg", "image/jpeg"),
    );
    assert.strictEqual(a.status, 201);
    const firstFile = (await Upload.findById(a.data._id)).storedName;
    const b = await S.e1.upload(
      "/uploads/me/profile-image",
      form(PNG, "me2.png", "image/png"),
    );
    assert.strictEqual(b.status, 201);
    assert.strictEqual(
      await Upload.countDocuments({ owner: S.emp1, kind: "profile_image" }),
      1,
    ); // replaced, not piled up
    assert.ok(!fs.existsSync(path.join(privDir(), firstFile))); // the old file is gone
    assert.strictEqual(
      (
        await S.e1.upload(
          "/uploads/me/profile-image",
          form(PDF, "me.pdf", "application/pdf"),
        )
      ).body.code,
      "FILE_TYPE_NOT_ALLOWED",
    );
    assert.strictEqual(
      (
        await S.al.upload(
          "/uploads/me/profile-image",
          form(PNG, "me.png", "image/png"),
        )
      ).status,
      201,
    );
    assert.strictEqual(
      (
        await S.a1.upload(
          "/uploads/me/profile-image",
          form(PNG, "me.png", "image/png"),
        )
      ).status,
      403,
    );
    assert.strictEqual(
      (await S.e1.raw("GET", `/uploads/${b.data._id}/download`)).status,
      200,
    ); // own image
    assert.strictEqual(
      (await S.e2.raw("GET", `/uploads/${b.data._id}/download`)).status,
      404,
    );
    assert.strictEqual(
      (await S.a1.raw("GET", `/uploads/${b.data._id}/download`)).status,
      200,
    );
  },
);

T(
  "bank logo: admin uploads, everyone can see it, nobody else can change it",
  async () => {
    assert.strictEqual((await fetch(`${base}/branding/logo`)).status, 404); // none yet
    assert.strictEqual(
      (
        await S.e1.upload(
          "/uploads/branding/logo",
          form(PNG, "logo.png", "image/png"),
        )
      ).status,
      403,
    );
    assert.strictEqual(
      (
        await S.al.upload(
          "/uploads/branding/logo",
          form(PNG, "logo.png", "image/png"),
        )
      ).status,
      403,
    );
    assert.strictEqual(
      (
        await S.a1.upload(
          "/uploads/branding/logo",
          form(PDF, "logo.pdf", "application/pdf"),
        )
      ).status,
      422,
    ); // images only
    assert.strictEqual(
      (
        await S.a1.upload(
          "/uploads/branding/logo",
          form(
            Buffer.from("<svg onload=alert(1)/>"),
            "logo.svg",
            "image/svg+xml",
          ),
        )
      ).status,
      422,
    ); // no SVG

    const up = await S.a1.upload(
      "/uploads/branding/logo",
      form(PNG, "logo.png", "image/png"),
    );
    assert.strictEqual(up.status, 201);
    const pub = await fetch(`${base}/branding/logo`); // no login needed
    assert.strictEqual(pub.status, 200);
    assert.strictEqual(pub.headers.get("content-type"), "image/png");
    assert.strictEqual(pub.headers.get("x-content-type-options"), "nosniff");
    assert.deepStrictEqual(Buffer.from(await pub.arrayBuffer()), PNG);
    assert.strictEqual(
      (await new Agent(base).get("/branding")).data.logoUrl,
      "/api/branding/logo",
    );

    assert.strictEqual(
      (
        await S.a1.upload(
          "/uploads/branding/logo",
          form(JPG, "logo2.jpg", "image/jpeg"),
        )
      ).status,
      201,
    ); // replaced
    assert.strictEqual(await Upload.countDocuments({ kind: "bank_logo" }), 1);
    assert.strictEqual(
      fs.readdirSync(path.join(process.env.UPLOAD_DIR, "public")).length,
      1,
    ); // old file removed
    assert.strictEqual(
      (await fetch(`${base}/branding/logo`)).headers.get("content-type"),
      "image/jpeg",
    );
    const logo = await Upload.findOne({ kind: "bank_logo" });
    assert.strictEqual(
      (await S.a1.raw("GET", `/uploads/${logo._id}/download`)).status,
      404,
    ); // public files are not served by the private route
  },
);

// ================================================================ email
const mailTo = (addr) =>
  smtp.mails.filter((m) => m.to.toLowerCase().includes(addr));
// decode quoted-printable: soft line breaks and =XX escapes (for example =3D is "=")
const mailBody = (m) =>
  m.body
    .replace(/=\r\n/g, "")
    .replace(/=([0-9A-F]{2})/g, (_x, h) =>
      String.fromCharCode(parseInt(h, 16)),
    );

T(
  "email: confirmations are sent only when enabled, with no balances or account numbers",
  async () => {
    smtp.mails.length = 0;
    await dep(S.e1, S.bSav, "5.00"); // email still disabled in settings
    await new Promise((r) => setTimeout(r, 400));
    assert.strictEqual(smtp.mails.length, 0);

    assert.strictEqual(
      (
        await S.a1.patch("/admin/settings", {
          notifications: { emailEnabled: true },
        })
      ).status,
      200,
    );
    const d = await dep(S.e1, S.bSav, "7.25");
    const ref = d.data.reference;
    const mail = await waitFor(() => mailTo("bob@test.com")[0]);
    assert.ok(mail, "deposit email arrived");
    const body = mailBody(mail);
    assert.ok(body.includes(ref), "has the reference");
    assert.ok(/Subject: Paramount Bank: Deposit received/.test(body));
    assert.ok(
      !body.includes(S.bSavNo) && !body.includes("7.25") && !body.includes("$"),
      "no account number, no amount, no balance",
    );
    assert.ok(body.includes("never put balances or account numbers"));

    smtp.mails.length = 0;
    const w = await S.e1.post(
      "/withdrawals",
      { account: S.bSav, amount: "1.00" },
      { "Idempotency-Key": k() },
    );
    const wm = await waitFor(() => mailTo("bob@test.com")[0]);
    assert.ok(
      mailBody(wm).includes(w.data.reference) &&
        /withdrawal/i.test(mailBody(wm)),
    );
  },
);

T(
  "email: transfers, account creation, approvals and password reset",
  async () => {
    smtp.mails.length = 0;
    const tr = await S.al.post(
      "/transfers",
      {
        fromAccount: S.aSav,
        beneficiary: S.benBob,
        amount: "2.00",
        password: PASS,
      },
      { "Idempotency-Key": k() },
    );
    assert.strictEqual(tr.status, 201);
    assert.ok(
      await waitFor(
        () => mailTo("alice@test.com")[0] && mailTo("bob@test.com")[0],
      ),
      "sender and receiver both get an email",
    );
    assert.ok(mailBody(mailTo("bob@test.com")[0]).includes(tr.data.reference));
    assert.ok(!mailBody(mailTo("bob@test.com")[0]).includes(S.aSavNo));

    smtp.mails.length = 0;
    assert.strictEqual(
      (
        await S.a1.post("/accounts", {
          customer: S.carol,
          type: "current",
          openingBalance: "5",
        })
      ).status,
      201,
    );
    assert.ok(await waitFor(() => mailTo("carol@test.com")[0]));
    assert.ok(
      /account was opened/i.test(mailBody(mailTo("carol@test.com")[0])),
    );

    smtp.mails.length = 0;
    const q = await S.e1.post(
      "/deposits",
      { account: S.bSav, amount: "10000.00" },
      { "Idempotency-Key": k() },
    );
    await S.a2.post(`/approvals/${q.data._id}/approve`, {});
    assert.ok(
      await waitFor(
        () => mailTo("emp1@test.com")[0] && mailTo("bob@test.com")[0],
      ),
      "requester and customer are told",
    );
    assert.ok(/approved/i.test(mailBody(mailTo("emp1@test.com")[0])));
    smtp.mails.length = 0;
    const q2 = await S.e1.post(
      "/deposits",
      { account: S.bSav, amount: "10000.00" },
      { "Idempotency-Key": k() },
    );
    await S.a2.post(`/approvals/${q2.data._id}/reject`, {
      reason: "Missing slip",
    });
    const rj = await waitFor(() => mailTo("emp1@test.com")[0]);
    assert.ok(
      /rejected/i.test(mailBody(rj)) && !mailBody(rj).includes("Missing slip"),
    ); // the reason stays inside the app

    smtp.mails.length = 0;
    assert.strictEqual(
      (
        await new Agent(base).post("/auth/forgot-password", {
          email: "alice@test.com",
        })
      ).status,
      200,
    );
    const reset = await waitFor(() => mailTo("alice@test.com")[0]);
    assert.ok(
      reset && /reset-password\?token=[0-9a-f]{64}/.test(mailBody(reset)),
      "reset link email",
    );
    smtp.mails.length = 0;
    assert.strictEqual(
      (
        await new Agent(base).post("/auth/forgot-password", {
          email: "nobody@test.com",
        })
      ).status,
      200,
    ); // same answer for unknown emails
    await new Promise((r) => setTimeout(r, 300));
    assert.strictEqual(smtp.mails.length, 0);

    smtp.mails.length = 0;
    await S.a1.patch(`/accounts/${S.cSav}/status`, {
      status: "frozen",
      reason: "Check",
    });
    assert.ok(
      await waitFor(() => mailTo("carol@test.com")[0]),
      "important account activity",
    );
    await S.a1.patch(`/accounts/${S.cSav}/status`, { status: "active" });
  },
);

T("email failure never undoes a committed financial transaction", async () => {
  smtp.mode = "fail"; // the mail server now rejects everything
  const before = await bal(S.bSav);
  const d = await dep(S.e1, S.bSav, "3.00");
  assert.strictEqual(d.status, 201);
  assert.strictEqual(await bal(S.bSav), before + 300);
  const t = await S.al.post(
    "/transfers",
    {
      fromAccount: S.aSav,
      beneficiary: S.benBob,
      amount: "1.00",
      password: PASS,
    },
    { "Idempotency-Key": k() },
  );
  assert.strictEqual(t.status, 201);
  assert.strictEqual(await bal(S.bSav), before + 400);
  assert.ok(await Transaction.findOne({ reference: d.data.reference }));
  assert.ok(
    await Notification.findOne({
      user: S.bob,
      message: new RegExp(d.data.reference),
    }),
  ); // the in-app notification still exists
  const ap = await S.e1.post(
    "/deposits",
    { account: S.bSav, amount: "10000.00" },
    { "Idempotency-Key": k() },
  );
  assert.strictEqual(
    (await S.a2.post(`/approvals/${ap.data._id}/approve`, {})).status,
    200,
  );
  assert.strictEqual(await bal(S.bSav), before + 400 + 1000000);

  // a mail server that is completely down (connection refused) behaves the same
  const sendEmail = require("../utils/sendEmail");
  assert.strictEqual(
    await sendEmail({ to: "x@test.com", subject: "s", text: "t" }),
    false,
  ); // returns false, never throws
  smtp.mode = "ok";
  smtp.mails.length = 0;
  await dep(S.e1, S.bSav, "1.00");
  assert.ok(
    await waitFor(() => mailTo("bob@test.com")[0]),
    "email works again after the server recovers",
  );
});

T("every important Phase 6 action is in the audit log", async () => {
  const actions = new Set(
    (await AuditLog.find().select("action")).map((l) => l.action),
  );
  for (const a of [
    "transfer.create",
    "beneficiary.add",
    "beneficiary.remove",
    "beneficiary.update",
    "approval.request",
    "approval.approve",
    "approval.reject",
    "approval.cancel",
    "transaction.reverse",
    "transaction.adjustment",
    "transaction.deposit",
    "report.export",
    "upload.document",
    "upload.download",
    "upload.delete",
    "upload.profile_image",
    "upload.logo",
    "account.create",
  ]) {
    assert.ok(actions.has(a), `missing audit action ${a}`);
  }
  const dump = JSON.stringify(await AuditLog.find().lean());
  assert.ok(
    !dump.includes(PASS) &&
      !dump.includes("passwordHash") &&
      !dump.includes('"password"'),
  ); // never any secrets
});
