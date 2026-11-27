// Phase 5 API tests. They run against a REAL MongoDB replica set (needed for transactions).
//   TEST_DB_URL="mongodb://127.0.0.1:27018/paramount_test?replicaSet=rs0" npm test
// Safety: the database name MUST contain "test". The test database is wiped at the start.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-test-secret-test-secret-123456";
process.env.BCRYPT_ROUNDS = "4"; // faster tests only

const test = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const accountService = require("../services/account.service");

const TEST_DB_URL = process.env.TEST_DB_URL;
const dbName = TEST_DB_URL
  ? new URL(TEST_DB_URL).pathname.replace("/", "")
  : "";
const skip =
  !TEST_DB_URL || !/test/i.test(dbName)
    ? 'Set TEST_DB_URL to a database whose name contains "test"'
    : false;

const { Agent, key } = require("./helpers");
const PASS = "Passw0rd!x";
const NEW_PASS = "N3wPassw0rd!";

let app, server, base;
let User, BankAccount, Transaction, AuditLog;
const S = {}; // shared state between tests (ids, agents)

const person = (n, extra = {}) => ({
  fullName: `Person ${n}`,
  email: `person${n}@test.com`,
  password: PASS,
  phone: "+911234567890",
  dateOfBirth: "1990-05-15",
  ...extra,
});

test.before(async () => {
  if (skip) return;
  await mongoose.connect(TEST_DB_URL);
  await mongoose.connection.dropDatabase();
  app = require("../app");
  ({ User, BankAccount, Transaction, AuditLog } = {
    User: require("../models/User"),
    BankAccount: require("../models/BankAccount"),
    Transaction: require("../models/Transaction"),
    AuditLog: require("../models/AuditLog"),
  });
  for (const m of Object.values(mongoose.models)) await m.syncIndexes();

  await User.create({
    role: "admin",
    fullName: "Test Admin",
    email: "admin@test.com",
    passwordHash: await User.hashPassword(PASS),
  });
  await new Promise((r) => {
    server = app.listen(0, r);
  });
  base = `http://127.0.0.1:${server.address().port}/api`;
});

test.after(async () => {
  if (server) server.close();
  if (!skip) await mongoose.disconnect();
});

const T = (name, fn) => test(name, { skip }, fn);

// ---------------------------------------------------------------- setup
T("admin can log in; wrong login door and wrong password fail", async () => {
  S.admin = new Agent(base);
  const ok = await S.admin.login("admin@test.com", PASS, "admin");
  assert.strictEqual(ok.status, 200);
  assert.strictEqual(ok.data.redirectTo, "/admin");
  assert.strictEqual(ok.data.user.passwordHash, undefined);

  const wrongDoor = await new Agent(base).login(
    "admin@test.com",
    PASS,
    "customer",
  );
  assert.strictEqual(wrongDoor.status, 401);
  const wrongPass = await new Agent(base).login(
    "admin@test.com",
    "Wrong123!x",
    "admin",
  );
  assert.strictEqual(wrongPass.status, 401);
});

T(
  "admin creates currency, first one becomes default; creates two branches",
  async () => {
    const usd = await S.admin.post("/currencies", {
      code: "usd",
      name: "US Dollar",
      symbol: "$",
    });
    assert.strictEqual(usd.status, 201);
    assert.strictEqual(usd.data.code, "USD");
    assert.strictEqual(usd.data.isDefault, true);
    S.usd = usd.data._id;

    const a = await S.admin.post("/branches", {
      name: "Main Branch",
      code: "pb001",
    });
    const b = await S.admin.post("/branches", {
      name: "City Branch",
      code: "PB002",
    });
    assert.strictEqual(a.status, 201);
    assert.strictEqual(a.data.code, "PB001");
    S.branchA = a.data._id;
    S.branchB = b.data._id;
  },
);

// ---------------------------------------------------------------- admin: employees
T(
  "admin creates an employee (no password in the response, code generated)",
  async () => {
    const r = await S.admin.post("/employees", {
      ...person(1, { fullName: "Emp One" }),
      email: "emp1@test.com",
      branch: S.branchA,
      designation: "Teller",
    });
    assert.strictEqual(r.status, 201);
    assert.match(r.data.employeeCode, /^EMP\d{6}$/);
    assert.strictEqual(r.data.passwordHash, undefined);
    assert.strictEqual(r.data.role, "employee");
    assert.ok(r.data.permissions.includes("process_deposits"));
    S.emp1 = r.data._id;

    const emp2 = await S.admin.post("/employees", {
      ...person(2),
      email: "emp2@test.com",
      branch: S.branchB,
    });
    S.emp2 = emp2.data._id;
    const emp3 = await S.admin.post("/employees", {
      ...person(3),
      email: "emp3@test.com",
      branch: S.branchA,
      permissions: ["create_accounts", "manage_assigned_customers"],
    });
    assert.deepStrictEqual(emp3.data.permissions, [
      "create_accounts",
      "manage_assigned_customers",
    ]);
    S.emp3 = emp3.data._id;
  },
);

T(
  "employee creation rejects duplicates, weak passwords, extra fields, bad permissions",
  async () => {
    assert.strictEqual(
      (
        await S.admin.post("/employees", {
          ...person(9),
          email: "emp1@test.com",
        })
      ).status,
      409,
    );
    assert.strictEqual(
      (await S.admin.post("/employees", { ...person(9), password: "weak" }))
        .status,
      422,
    );
    const extra = await S.admin.post("/employees", {
      ...person(9),
      role: "admin",
    });
    assert.strictEqual(extra.status, 422);
    assert.strictEqual(extra.body.code, "FIELD_NOT_ALLOWED");
    assert.strictEqual(
      (
        await S.admin.post("/employees", {
          ...person(9),
          permissions: ["manage_settings"],
        })
      ).status,
      422,
    );
  },
);

T("admin lists/searches/filters/gets/updates employees", async () => {
  const list = await S.admin.get("/employees?search=emp1@test.com&limit=5");
  assert.strictEqual(list.status, 200);
  assert.strictEqual(list.meta.total, 1);
  assert.strictEqual(
    (await S.admin.get(`/employees?branch=${S.branchB}`)).meta.total,
    1,
  );
  assert.strictEqual(
    (await S.admin.get("/employees?status=inactive")).meta.total,
    0,
  );

  const one = await S.admin.get(`/employees/${S.emp1}`);
  assert.strictEqual(one.data.branch.code, "PB001");
  const up = await S.admin.patch(`/employees/${S.emp1}`, {
    designation: "Senior Teller",
    phone: "+911111111111",
  });
  assert.strictEqual(up.data.designation, "Senior Teller");
  assert.strictEqual(
    (await S.admin.patch(`/employees/${S.emp1}`, { permissions: [] })).status,
    422,
  ); // not allowed here
});

T("admin assigns branch and permissions; employees log in", async () => {
  const br = await S.admin.patch(`/employees/${S.emp3}/branch`, {
    branch: S.branchA,
  });
  assert.strictEqual(br.status, 200);
  const pr = await S.admin.put(`/employees/${S.emp1}/permissions`, {
    permissions: [
      "manage_assigned_customers",
      "create_accounts",
      "process_deposits",
      "process_withdrawals",
      "view_assigned_transactions",
      "process_deposits",
    ],
  });
  assert.strictEqual(pr.data.permissions.length, 5); // duplicate removed

  S.e1 = new Agent(base);
  S.e2 = new Agent(base);
  S.e3 = new Agent(base);
  assert.strictEqual(
    (await S.e1.login("emp1@test.com", PASS, "employee")).data.redirectTo,
    "/employee",
  );
  assert.strictEqual(
    (await S.e2.login("emp2@test.com", PASS, "employee")).status,
    200,
  );
  assert.strictEqual(
    (await S.e3.login("emp3@test.com", PASS, "employee")).status,
    200,
  );
});

T(
  "employee cannot change own permissions or other protected fields",
  async () => {
    const self = await S.e1.patch("/employees/me", {
      permissions: ["process_deposits"],
      branch: S.branchB,
      role: "admin",
      status: "active",
    });
    assert.strictEqual(self.status, 422);
    assert.strictEqual(self.body.code, "FIELD_NOT_ALLOWED");
    assert.strictEqual(
      (await S.e1.put(`/employees/${S.emp1}/permissions`, { permissions: [] }))
        .status,
      403,
    );
    const ok = await S.e1.patch("/employees/me", {
      phone: "+919999999999",
      address: { city: "Lucknow", hack: "x" },
    });
    assert.strictEqual(ok.status, 200);
    assert.strictEqual(ok.data.phone, "+919999999999");
    assert.deepStrictEqual(ok.data.address, { city: "Lucknow" }); // unknown address key dropped
    const db = await User.findById(S.emp1);
    assert.strictEqual(db.permissions.length, 5);
    assert.strictEqual(String(db.branch), S.branchA);
  },
);

T("admin resets employee password; old password stops working", async () => {
  const r = await S.admin.post(`/employees/${S.emp3}/reset-password`, {
    newPassword: NEW_PASS,
  });
  assert.strictEqual(r.status, 200);
  assert.strictEqual((await S.e3.get("/employees/me")).status, 401); // old session ended
  assert.strictEqual(
    (await new Agent(base).login("emp3@test.com", PASS, "employee")).status,
    401,
  );
  S.e3 = new Agent(base);
  assert.strictEqual(
    (await S.e3.login("emp3@test.com", NEW_PASS, "employee")).status,
    200,
  );
});

T(
  "deactivated employee is logged out and cannot log in; can be re-activated",
  async () => {
    const x = await S.admin.post("/employees", {
      ...person(8),
      email: "emp8@test.com",
      branch: S.branchA,
    });
    const agent = new Agent(base);
    await agent.login("emp8@test.com", PASS, "employee");
    assert.strictEqual((await agent.get("/employees/me")).status, 200);
    assert.strictEqual(
      (
        await S.admin.patch(`/employees/${x.data._id}/status`, {
          status: "inactive",
        })
      ).status,
      200,
    );
    assert.strictEqual((await agent.get("/employees/me")).status, 401); // session killed
    const blocked = await new Agent(base).login(
      "emp8@test.com",
      PASS,
      "employee",
    );
    assert.strictEqual(blocked.status, 403);
    assert.strictEqual(blocked.body.code, "ACCOUNT_INACTIVE");
    assert.strictEqual(
      (
        await S.admin.patch(`/employees/${x.data._id}/status`, {
          status: "active",
        })
      ).status,
      200,
    );
    assert.strictEqual(
      (await new Agent(base).login("emp8@test.com", PASS, "employee")).status,
      200,
    );
    assert.strictEqual(
      (
        await S.admin.patch(`/employees/${S.admin.adminId || "x"}/status`, {
          status: "inactive",
        })
      ).status,
      422,
    ); // bad id
  },
);

// ---------------------------------------------------------------- customers
T(
  "admin registers a customer; employee registers customers (branch forced to own)",
  async () => {
    const c1 = await S.admin.post("/customers", {
      ...person(11, { fullName: "Cust One" }),
      email: "c1@test.com",
      branch: S.branchA,
    });
    assert.strictEqual(c1.status, 201);
    assert.match(c1.data.customerNumber, /^CUS\d{8}$/);
    assert.strictEqual(c1.data.role, "customer");
    S.c1 = c1.data._id;

    const c2 = await S.e1.post("/customers", {
      ...person(12, { fullName: "Cust Two" }),
      email: "c2@test.com",
    });
    assert.strictEqual(c2.status, 201);
    assert.strictEqual(c2.data.branch._id, S.branchA);
    assert.strictEqual(c2.data.assignedEmployee._id, S.emp1);
    S.c2 = c2.data._id;

    const forced = await S.e1.post("/customers", {
      ...person(13),
      branch: S.branchB,
    });
    assert.strictEqual(forced.status, 422); // employee cannot choose a branch

    const c3 = await S.e2.post("/customers", {
      ...person(14, { fullName: "Cust Three" }),
      email: "c3@test.com",
    });
    assert.strictEqual(c3.data.branch._id, S.branchB);
    S.c3 = c3.data._id;
  },
);

T(
  "customer registration validation: age, duplicate email, missing branch for admin",
  async () => {
    const kid = await S.admin.post("/customers", {
      ...person(20),
      dateOfBirth: new Date().toISOString().slice(0, 10),
      branch: S.branchA,
    });
    assert.strictEqual(kid.status, 422);
    assert.strictEqual(
      (
        await S.admin.post("/customers", {
          ...person(11),
          email: "c1@test.com",
          branch: S.branchA,
        })
      ).status,
      409,
    );
    assert.strictEqual(
      (await S.admin.post("/customers", person(21))).status,
      422,
    );
    assert.strictEqual((await S.e3.post("/customers", person(22))).status, 201); // emp3 has manage_assigned_customers
  },
);

T("employee only sees and edits customers of own branch", async () => {
  const list = await S.e1.get("/customers?limit=50");
  const names = list.data.map((c) => c.fullName);
  assert.ok(names.includes("Cust One") && names.includes("Cust Two"));
  assert.ok(!names.includes("Cust Three"));
  assert.strictEqual((await S.e1.get(`/customers/${S.c3}`)).status, 404);
  assert.strictEqual(
    (await S.e1.patch(`/customers/${S.c3}`, { phone: "+912222222222" })).status,
    404,
  );
  assert.strictEqual(
    (await S.e1.get("/customers?search=cust%20two")).meta.total,
    1,
  );
  assert.strictEqual(
    (await S.e1.get("/customers?assignedToMe=true")).meta.total >= 1,
    true,
  );

  const up = await S.e1.patch(`/customers/${S.c2}`, { phone: "+913333333333" });
  assert.strictEqual(up.data.phone, "+913333333333");
  assert.strictEqual(
    (
      await S.e1.patch(`/customers/${S.c2}`, {
        fullName: "Hacked",
        email: "x@x.com",
      })
    ).status,
    422,
  ); // employees cannot change these
  assert.strictEqual(
    (await S.e1.patch(`/customers/${S.c2}/status`, { status: "inactive" }))
      .status,
    403,
  );
});

T("admin updates and (de)activates customers", async () => {
  const up = await S.admin.patch(`/customers/${S.c1}`, {
    fullName: "Cust One Updated",
    assignedEmployee: S.emp1,
  });
  assert.strictEqual(up.data.fullName, "Cust One Updated");
  assert.strictEqual(
    (await S.admin.patch(`/customers/${S.c1}`, { assignedEmployee: S.emp2 }))
      .status,
    400,
  ); // emp2 is in another branch
  assert.strictEqual(
    (await S.admin.patch(`/customers/${S.c1}`, { fullName: "Cust One" }))
      .status,
    200,
  );

  const a = new Agent(base);
  await a.login("c2@test.com", PASS, "customer");
  assert.strictEqual(
    (await S.admin.patch(`/customers/${S.c2}/status`, { status: "inactive" }))
      .status,
    200,
  );
  assert.strictEqual((await a.get("/customers/me")).status, 401);
  assert.strictEqual(
    (await new Agent(base).login("c2@test.com", PASS, "customer")).status,
    403,
  );
  assert.strictEqual(
    (await S.admin.patch(`/customers/${S.c2}/status`, { status: "active" }))
      .status,
    200,
  );
});

// ---------------------------------------------------------------- accounts
T(
  "employee creates a bank account with opening balance and ledger entry",
  async () => {
    const r = await S.e1.post("/accounts", {
      customer: S.c2,
      type: "savings",
      openingBalance: "500.00",
    });
    assert.strictEqual(r.status, 201);
    assert.match(r.data.accountNumber, /^\d{12}$/);
    assert.strictEqual(r.data.balance, 50000);
    assert.strictEqual(r.data.balanceFormatted, "$500.00");
    assert.strictEqual(r.data.status, "active");
    assert.strictEqual(r.data.branch._id, S.branchA);
    S.acc2 = r.data._id;
    S.acc2No = r.data.accountNumber;

    const ledger = await Transaction.find({ account: S.acc2 });
    assert.strictEqual(ledger.length, 1);
    assert.strictEqual(ledger[0].amount, 50000);
    assert.strictEqual(ledger[0].balanceAfter, 50000);
  },
);

T("admin creates accounts; account numbers are unique", async () => {
  const r1 = await S.admin.post("/accounts", {
    customer: S.c1,
    type: "savings",
    openingBalance: 100,
  });
  const r2 = await S.admin.post("/accounts", {
    customer: S.c1,
    type: "current",
  });
  const r3 = await S.e2.post("/accounts", {
    customer: S.c3,
    type: "savings",
    openingBalance: "250.50",
  });
  assert.deepStrictEqual([r1.status, r2.status, r3.status], [201, 201, 201]);
  assert.strictEqual(r3.data.balance, 25050);
  S.acc1 = r1.data._id;
  S.acc1No = r1.data.accountNumber;
  S.acc3 = r3.data._id;

  const numbers = [
    S.acc2No,
    r1.data.accountNumber,
    r2.data.accountNumber,
    r3.data.accountNumber,
  ];
  assert.strictEqual(new Set(numbers).size, 4);
  // the database itself also refuses a duplicate number
  await assert.rejects(
    BankAccount.create({
      accountNumber: S.acc2No,
      customer: S.c3,
      branch: S.branchB,
      currency: S.usd,
      type: "fixed_deposit",
      openedBy: S.c3,
    }),
    (e) => e.code === 11000,
  );
});

T("duplicate and invalid account creation is rejected", async () => {
  const dup = await S.e1.post("/accounts", { customer: S.c2, type: "savings" });
  assert.strictEqual(dup.status, 409);
  assert.strictEqual(dup.body.code, "DUPLICATE_ACCOUNT");

  // two requests at the same moment: only one account is created
  const [a, b] = await Promise.all([
    S.admin.post("/accounts", { customer: S.c3, type: "current" }),
    S.e2.post("/accounts", { customer: S.c3, type: "current" }),
  ]);
  assert.deepStrictEqual([a.status, b.status].sort(), [201, 409]);

  assert.strictEqual(
    (await S.e1.post("/accounts", { customer: S.c2, type: "gold" })).status,
    422,
  );
  assert.strictEqual(
    (
      await S.e1.post("/accounts", {
        customer: S.c2,
        type: "current",
        openingBalance: "10.123",
      })
    ).status,
    422,
  );
  assert.strictEqual(
    (
      await S.e1.post("/accounts", {
        customer: S.c2,
        type: "current",
        openingBalance: -5,
      })
    ).status,
    422,
  );
  assert.strictEqual(
    (
      await S.e1.post("/accounts", {
        customer: S.c2,
        type: "current",
        openingBalance: "abc",
      })
    ).status,
    422,
  );
  assert.strictEqual(
    (
      await S.e1.post("/accounts", {
        customer: new mongoose.Types.ObjectId().toString(),
        type: "current",
      })
    ).status,
    404,
  );
  assert.strictEqual(
    (
      await S.e1.post("/accounts", {
        customer: S.c2,
        type: "current",
        balance: 999999,
      })
    ).status,
    422,
  ); // cannot send balance
  assert.strictEqual(
    (
      await S.e1.post("/accounts", {
        customer: S.c2,
        type: "current",
        branch: S.branchB,
      })
    ).status,
    422,
  ); // employee cannot choose branch
  assert.strictEqual(
    (
      await S.admin.post("/accounts", {
        customer: S.c2,
        type: "current",
        branch: S.branchB,
      })
    ).status,
    422,
  ); // branch must match customer
});

T(
  "employee branch rules for account creation; deposit permission for opening money",
  async () => {
    assert.strictEqual(
      (await S.e1.post("/accounts", { customer: S.c3, type: "current" }))
        .status,
      404,
    ); // customer is in branch B
    const noPerm = await S.e3.post("/accounts", {
      customer: S.c2,
      type: "current",
      openingBalance: "10",
    });
    assert.strictEqual(noPerm.status, 403); // emp3 has no deposit permission
    assert.strictEqual(
      (await S.e3.post("/accounts", { customer: S.c2, type: "current" }))
        .status,
      201,
    ); // zero balance is fine
  },
);

T("opening balance rule from settings is enforced", async () => {
  const set = await S.admin.patch("/admin/settings", {
    accountRules: { minOpeningBalance: 10000 },
  });
  assert.strictEqual(set.data.accountRules.minOpeningBalance, 10000);
  const low = await S.e1.post("/accounts", {
    customer: S.c2,
    type: "fixed_deposit",
    openingBalance: "50",
  });
  assert.strictEqual(low.status, 422);
  assert.strictEqual(low.body.code, "OPENING_BALANCE_TOO_LOW");
  assert.strictEqual(
    (
      await S.e1.post("/accounts", {
        customer: S.c2,
        type: "fixed_deposit",
        openingBalance: "100",
      })
    ).status,
    201,
  );
  await S.admin.patch("/admin/settings", {
    accountRules: { minOpeningBalance: 0 },
  });
});

T("account search, filters, sorting and pagination respect scope", async () => {
  const all = await S.admin.get("/accounts?limit=2&sortBy=balance&order=asc");
  assert.strictEqual(all.data.length, 2);
  assert.ok(all.meta.total >= 5);
  assert.ok(all.data[0].balance <= all.data[1].balance);

  assert.strictEqual(
    (await S.admin.get(`/accounts?search=${S.acc2No}`)).meta.total,
    1,
  );
  assert.ok((await S.admin.get("/accounts?search=cust%20one")).meta.total >= 2); // by customer name
  assert.ok(
    (await S.admin.get("/accounts?type=current&status=active")).meta.total >= 2,
  );

  const mine = await S.e1.get("/accounts?limit=100");
  assert.ok(mine.data.every((a) => a.branch._id === S.branchA)); // employee: own branch only
  assert.strictEqual(
    (
      await S.e1.get(
        `/accounts?search=${(await BankAccount.findById(S.acc3)).accountNumber}`,
      )
    ).meta.total,
    0,
  );
  assert.strictEqual((await S.e1.get(`/accounts/${S.acc3}`)).status, 404);
  assert.strictEqual((await S.e1.get(`/accounts/${S.acc2}`)).status, 200);
  assert.strictEqual(
    (await S.admin.get(`/customers/${S.c1}/accounts`)).meta.total,
    2,
  );
});

// ---------------------------------------------------------------- authorization
T("unauthenticated requests are rejected", async () => {
  const anon = new Agent(base);
  for (const p of [
    "/employees",
    "/customers",
    "/accounts",
    "/transactions",
    "/branches",
    "/currencies",
    "/admin/settings",
    "/notifications",
    "/customers/me",
  ]) {
    assert.strictEqual((await anon.get(p)).status, 401, p);
  }
});

T("employee cannot reach admin-only APIs", async () => {
  assert.strictEqual((await S.e1.get("/employees")).status, 403);
  assert.strictEqual((await S.e1.post("/employees", person(30))).status, 403);
  assert.strictEqual(
    (await S.e1.post("/branches", { name: "X Branch", code: "XX1" })).status,
    403,
  );
  assert.strictEqual((await S.e1.get("/branches")).status, 403);
  assert.strictEqual(
    (await S.e1.post("/currencies", { code: "EUR", name: "Euro", symbol: "E" }))
      .status,
    403,
  );
  assert.strictEqual((await S.e1.get("/admin/settings")).status, 403);
  assert.strictEqual((await S.e1.get("/admin/audit-logs")).status, 403);
  assert.strictEqual(
    (await S.e1.patch("/branding", { bankName: "Evil Bank" })).status,
    403,
  );
  assert.strictEqual(
    (
      await S.e1.patch(`/accounts/${S.acc2}/status`, {
        status: "frozen",
        reason: "because",
      })
    ).status,
    403,
  );
  assert.strictEqual((await S.e1.get("/employees/me/dashboard")).status, 200);
});

T("employee without a permission is blocked on the backend", async () => {
  assert.strictEqual((await S.e3.get("/transactions")).status, 403); // no view_assigned_transactions
  assert.strictEqual(
    (
      await S.e3.post(
        "/deposits",
        { account: S.acc2, amount: 10 },
        { "Idempotency-Key": key() },
      )
    ).status,
    403,
  );
  assert.strictEqual(
    (
      await S.e3.post(
        "/withdrawals",
        { account: S.acc2, amount: 10 },
        { "Idempotency-Key": key() },
      )
    ).status,
    403,
  );
  assert.strictEqual((await S.e3.get("/customers/me")).status, 403);
});

T("customers cannot reach staff or admin APIs", async () => {
  S.cu1 = new Agent(base);
  assert.strictEqual(
    (await S.cu1.login("c1@test.com", PASS, "customer")).data.redirectTo,
    "/customer",
  );
  for (const p of [
    "/employees",
    "/customers",
    `/customers/${S.c2}`,
    "/accounts",
    `/accounts/${S.acc2}`,
    "/transactions",
    "/deposits",
    "/withdrawals",
    "/branches",
    "/admin/settings",
    "/employees/me",
  ]) {
    assert.strictEqual((await S.cu1.get(p)).status, 403, p);
  }
  assert.strictEqual(
    (
      await S.cu1.post(
        "/deposits",
        { account: S.acc1, amount: 1000000 },
        { "Idempotency-Key": key() },
      )
    ).status,
    403,
  );
  assert.strictEqual(
    (await S.cu1.post("/accounts", { customer: S.c1, type: "fixed_deposit" }))
      .status,
    403,
  );
  assert.strictEqual(
    (await S.cu1.patch(`/accounts/${S.acc1}/status`, { status: "active" }))
      .status,
    403,
  );
});

T(
  "customer cannot read another customer's account or transactions (IDOR)",
  async () => {
    const own = await S.cu1.get(`/customers/me/accounts/${S.acc1}`);
    assert.strictEqual(own.status, 200);
    assert.strictEqual(own.data.customer._id, S.c1);

    assert.strictEqual(
      (await S.cu1.get(`/customers/me/accounts/${S.acc2}`)).status,
      404,
    );
    assert.strictEqual(
      (await S.cu1.get(`/customers/me/accounts/${S.acc2}/balance`)).status,
      404,
    );
    assert.strictEqual(
      (await S.cu1.get(`/customers/me/accounts/${S.acc3}`)).status,
      404,
    );

    const theirTxn = await Transaction.findOne({ account: S.acc2 });
    assert.strictEqual(
      (await S.cu1.get(`/customers/me/transactions/${theirTxn._id}`)).status,
      404,
    );
    const list = await S.cu1.get("/customers/me/transactions?limit=100");
    assert.ok(list.data.every((t) => t.account.accountNumber !== S.acc2No));
    // trying to filter by someone else's account or customer simply returns nothing
    assert.strictEqual(
      (await S.cu1.get(`/customers/me/transactions?account=${S.acc2}`)).meta
        .total,
      0,
    );
    const filteredByOtherCustomer = await S.cu1.get(
      `/customers/me/transactions?customer=${S.c2}`,
    );

    assert.strictEqual(
      filteredByOtherCustomer.data.every(
        (t) => String(t.customer?._id || t.customer) === String(S.c1),
      ),
      true,
    );
    assert.strictEqual(
      (await S.cu1.get("/customers/me/accounts/not-an-id")).status,
      422,
    );
  },
);

// ---------------------------------------------------------------- deposits / withdrawals
T(
  "deposit works, returns reference and updates balance; duplicate key does not double-deposit",
  async () => {
    const k = key();
    const r = await S.e1.post(
      "/deposits",
      { account: S.acc2, amount: "100.00", description: "Cash deposit" },
      { "Idempotency-Key": k },
    );
    assert.strictEqual(r.status, 201);
    assert.match(r.data.reference, /^TXN\d{8}[0-9A-F]{10}$/);
    assert.strictEqual(r.data.balanceAfter, 60000);
    assert.strictEqual(r.data.amountFormatted, "$100.00");
    assert.strictEqual(r.data.performedByRole, "employee");

    const again = await S.e1.post(
      "/deposits",
      { account: S.acc2, amount: "100.00", description: "Cash deposit" },
      { "Idempotency-Key": k },
    );
    assert.strictEqual(again.status, 200);
    assert.strictEqual(again.meta.replayed, true);
    assert.strictEqual(again.data.reference, r.data.reference);
    assert.strictEqual((await BankAccount.findById(S.acc2)).balance, 60000);

    const diff = await S.e1.post(
      "/deposits",
      { account: S.acc2, amount: "999.00" },
      { "Idempotency-Key": k },
    );
    assert.strictEqual(diff.status, 409);
    assert.strictEqual(diff.body.code, "IDEMPOTENCY_CONFLICT");
  },
);

T("simultaneous identical deposits move money only once", async () => {
  const k = key();
  const before = (await BankAccount.findById(S.acc2)).balance;
  const results = await Promise.all(
    Array.from({ length: 5 }, () =>
      S.e1.post(
        "/deposits",
        { account: S.acc2, amount: "10.00" },
        { "Idempotency-Key": k },
      ),
    ),
  );
  assert.ok(
    results.every((x) => [200, 201].includes(x.status)),
    JSON.stringify(results.map((x) => x.status)),
  );
  assert.strictEqual(
    (await BankAccount.findById(S.acc2)).balance,
    before + 1000,
  );
  assert.strictEqual(
    await Transaction.countDocuments({ idempotencyKey: k }),
    1,
  );
});

T("deposit/withdrawal input is validated", async () => {
  const h = () => ({ "Idempotency-Key": key() });
  assert.strictEqual(
    (await S.e1.post("/deposits", { account: S.acc2, amount: 10 })).status,
    422,
  ); // no key
  assert.strictEqual(
    (await S.e1.post("/deposits", { account: S.acc2, amount: 0 }, h())).status,
    422,
  );
  assert.strictEqual(
    (await S.e1.post("/deposits", { account: S.acc2, amount: -5 }, h())).status,
    422,
  );
  assert.strictEqual(
    (await S.e1.post("/deposits", { account: S.acc2, amount: "1.999" }, h()))
      .status,
    422,
  );
  assert.strictEqual(
    (await S.e1.post("/deposits", { account: S.acc2, amount: "abc" }, h()))
      .status,
    422,
  );
  assert.strictEqual(
    (await S.e1.post("/deposits", { account: S.acc2, amount: 1e21 }, h()))
      .status,
    422,
  );
  assert.strictEqual(
    (
      await S.e1.post(
        "/deposits",
        { account: S.acc2, amount: 5, balance: 1 },
        h(),
      )
    ).status,
    422,
  );
  assert.strictEqual(
    (
      await S.e1.post(
        "/deposits",
        { account: S.acc2, amount: "999999999" },
        h(),
      )
    ).status,
    422,
  ); // above per-deposit limit
  assert.strictEqual(
    (
      await S.e1.post(
        "/deposits",
        { account: new mongoose.Types.ObjectId().toString(), amount: 5 },
        h(),
      )
    ).status,
    404,
  );
  assert.strictEqual(
    (await S.e1.post("/deposits", { account: S.acc3, amount: 5 }, h())).status,
    404,
  ); // other branch
  assert.strictEqual(
    (await S.e1.post("/withdrawals", { account: S.acc3, amount: 5 }, h()))
      .status,
    404,
  );
});

T("withdrawal checks balance and never allows a negative balance", async () => {
  const bal = (await BankAccount.findById(S.acc2)).balance; // 61000
  const tooMuch = await S.e1.post(
    "/withdrawals",
    { account: S.acc2, amount: "99999" },
    { "Idempotency-Key": key() },
  );
  assert.strictEqual(tooMuch.status, 409);
  assert.strictEqual(tooMuch.body.code, "INSUFFICIENT_FUNDS");

  const ok = await S.e1.post(
    "/withdrawals",
    { account: S.acc2, amount: "10.00" },
    { "Idempotency-Key": key() },
  );
  assert.strictEqual(ok.status, 201);
  assert.strictEqual(ok.data.balanceAfter, bal - 1000);
  assert.strictEqual(ok.data.direction, "debit");
});

T(
  "10 parallel withdrawals on a small balance: balance never goes below zero",
  async () => {
    const c = await S.admin.post("/customers", {
      ...person(40, { fullName: "Race Customer" }),
      email: "race@test.com",
      branch: S.branchA,
      assignedEmployee: S.emp1,
    });

    const acc = await S.admin.post("/accounts", {
      customer: c.data._id,
      type: "savings",
      openingBalance: "250.00",
    });

    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        S.e1.post(
          "/withdrawals",
          { account: acc.data._id, amount: "100.00" },
          { "Idempotency-Key": key() },
        ),
      ),
    );

    const ok = results.filter((r) => r.status === 201).length;

    const rejected = results.filter(
      (r) => r.status === 409 && r.body.code === "INSUFFICIENT_FUNDS",
    ).length;

    assert.strictEqual(ok, 2);
    assert.strictEqual(rejected, 8);
    assert.strictEqual(
      (await BankAccount.findById(acc.data._id)).balance,
      5000,
    );
  },
);

T("ledger always adds up to the account balance", async () => {
  for (const id of [S.acc1, S.acc2, S.acc3]) {
    const rows = await Transaction.find({ account: id });
    const sum = rows.reduce(
      (t, r) => t + (r.direction === "credit" ? r.amount : -r.amount),
      0,
    );
    assert.strictEqual(sum, (await BankAccount.findById(id)).balance);
    const last = rows.sort((a, b) => a.createdAt - b.createdAt).pop();
    assert.strictEqual(last.balanceAfter, sum);
  }
});

T("frozen and inactive accounts cannot be used", async () => {
  assert.strictEqual(
    (await S.admin.patch(`/accounts/${S.acc2}/status`, { status: "frozen" }))
      .status,
    422,
  ); // reason required
  const fr = await S.admin.patch(`/accounts/${S.acc2}/status`, {
    status: "frozen",
    reason: "Suspicious activity",
  });
  assert.strictEqual(fr.data.status, "frozen");
  const dep = await S.e1.post(
    "/deposits",
    { account: S.acc2, amount: 5 },
    { "Idempotency-Key": key() },
  );
  assert.strictEqual(dep.status, 409);
  assert.strictEqual(dep.body.code, "ACCOUNT_NOT_ACTIVE");
  assert.strictEqual(
    (
      await S.e1.post(
        "/withdrawals",
        { account: S.acc2, amount: 5 },
        { "Idempotency-Key": key() },
      )
    ).status,
    409,
  );

  const react = await S.admin.patch(`/accounts/${S.acc2}/status`, {
    status: "active",
  });
  assert.strictEqual(react.data.status, "active");
  assert.strictEqual(
    (
      await S.e1.post(
        "/deposits",
        { account: S.acc2, amount: 5 },
        { "Idempotency-Key": key() },
      )
    ).status,
    201,
  );

  // deactivation needs a zero balance
  const blocked = await S.admin.patch(`/accounts/${S.acc2}/status`, {
    status: "inactive",
    reason: "Closing",
  });
  assert.strictEqual(blocked.status, 409);
  assert.strictEqual(blocked.body.code, "ACCOUNT_HAS_BALANCE");

  const x = await S.admin.post("/customers", {
    ...person(41),
    email: "zero@test.com",
    branch: S.branchA,
    assignedEmployee: S.emp1,
  });
  const empty = await S.admin.post("/accounts", {
    customer: x.data._id,
    type: "current",
  });
  assert.strictEqual(
    (
      await S.admin.patch(`/accounts/${empty.data._id}/status`, {
        status: "inactive",
        reason: "Not needed",
      })
    ).status,
    200,
  );
  assert.strictEqual(
    (
      await S.e1.post(
        "/deposits",
        { account: empty.data._id, amount: 5 },
        { "Idempotency-Key": key() },
      )
    ).status,
    409,
  );
  // an inactive account no longer blocks a new one of the same type
  assert.strictEqual(
    (await S.admin.post("/accounts", { customer: x.data._id, type: "current" }))
      .status,
    201,
  );
});

T("deposit to an account of an inactive customer is refused", async () => {
  const x = await S.admin.post("/customers", {
    ...person(42),
    email: "inactive@test.com",
    branch: S.branchA,
    assignedEmployee: S.emp1,
  });

  const acc = await S.admin.post("/accounts", {
    customer: x.data._id,
    type: "savings",
  });

  await S.admin.patch(`/customers/${x.data._id}/status`, {
    status: "inactive",
  });

  const r = await S.e1.post(
    "/deposits",
    { account: acc.data._id, amount: 5 },
    { "Idempotency-Key": key() },
  );

  assert.strictEqual(r.status, 409);
  assert.strictEqual(r.body.code, "CUSTOMER_INACTIVE");

  assert.strictEqual(
    (
      await S.admin.post("/accounts", {
        customer: x.data._id,
        type: "current",
      })
    ).status,
    409,
  );
});

T(
  "financial records cannot be deleted and audit logs cannot be changed",
  async () => {
    await assert.rejects(Transaction.deleteMany({}), /cannot be deleted/);
    await assert.rejects(
      Transaction.deleteOne({ _id: new mongoose.Types.ObjectId() }),
      /cannot be deleted/,
    );
    const t = await Transaction.findOne();
    await assert.rejects(t.deleteOne(), /cannot be deleted/);
    await assert.rejects(
      AuditLog.deleteMany({}),
      /cannot be changed or deleted/,
    );
    await assert.rejects(
      AuditLog.updateMany({}, { action: "x" }),
      /cannot be changed or deleted/,
    );
  },
);

// ---------------------------------------------------------------- transactions (staff views)
T(
  "employee sees only own-branch transactions; admin sees all; search and filters work",
  async () => {
    const emp = await S.e1.get("/transactions?limit=100");
    assert.strictEqual(emp.status, 200, JSON.stringify(emp.body));
    assert.ok(emp.data.length > 0);
    assert.ok(emp.data.every((t) => String(t.account.accountNumber) !== null));
    const branchB = await Transaction.countDocuments({ branch: S.branchB });
    const all = await S.admin.get("/transactions?limit=100");
    assert.strictEqual(all.meta.total - emp.meta.total >= branchB, true);
    assert.strictEqual(
      emp.data.some((t) => t.account._id === S.acc3),
      false,
    );

    const one = emp.data[0];
    assert.strictEqual(
      (await S.e1.get(`/transactions/${one._id}`)).status,
      200,
    );
    const other = await Transaction.findOne({ branch: S.branchB });
    assert.strictEqual(
      (await S.e1.get(`/transactions/${other._id}`)).status,
      404,
    );
    assert.strictEqual(
      (await S.admin.get(`/transactions/${other._id}`)).status,
      200,
    );

    assert.strictEqual(
      (await S.admin.get(`/transactions?search=${one.reference}`)).meta.total,
      1,
    );
    assert.strictEqual(
      (await S.admin.get(`/transactions?search=${S.acc2No}`)).data.every(
        (t) => t.account.accountNumber === S.acc2No,
      ),
      true,
    );
    assert.ok(
      (await S.admin.get("/transactions?type=deposit")).data.every(
        (t) => t.type === "deposit",
      ),
    );
    assert.ok(
      (await S.admin.get("/transactions?direction=debit")).data.every(
        (t) => t.direction === "debit",
      ),
    );
    const today = new Date().toISOString().slice(0, 10);
    assert.ok(
      (await S.admin.get(`/transactions?from=${today}&to=${today}`)).meta
        .total > 0,
    );
    assert.strictEqual(
      (await S.admin.get("/transactions?from=2000-01-01&to=2000-01-02")).meta
        .total,
      0,
    );
    assert.strictEqual(
      (await S.admin.get("/transactions?type=hack")).status,
      422,
    );
    const asc = await S.admin.get(
      "/transactions?sortBy=amount&order=asc&limit=3",
    );
    assert.ok(asc.data[0].amount <= asc.data[1].amount);
    assert.ok(
      (await S.e1.get("/deposits")).data.every((t) => t.type === "deposit"),
    );
    assert.ok(
      (await S.e1.get("/withdrawals")).data.every(
        (t) => t.type === "withdrawal",
      ),
    );
    assert.ok(
      (await S.admin.get(`/customers/${S.c2}/transactions`)).data.every(
        (t) => String(t.customer?._id) === S.c2,
      ),
    );
    assert.strictEqual(
      (await S.e1.get(`/customers/${S.c3}/transactions`)).status,
      404,
    );
  },
);

// ---------------------------------------------------------------- customer self-service
T(
  "customer dashboard, profile, accounts, balance, transactions, notifications",
  async () => {
    S.cu2 = new Agent(base);
    await S.cu2.login("c2@test.com", PASS, "customer");

    const dash = await S.cu2.get("/customers/me/dashboard");
    assert.strictEqual(dash.status, 200);
    assert.ok(dash.data.accounts.length >= 2);
    assert.ok(dash.data.recentTransactions.length > 0);
    assert.ok(dash.data.totalBalances[0].total > 0);
    assert.ok(dash.data.monthly.some((m) => m.type === "income"));
    assert.ok(dash.data.unreadNotifications > 0);
    assert.ok(
      dash.data.recentTransactions.every(
        (t) => t.performedBy.fullName === undefined,
      ),
    ); // staff names hidden from customers

    const prof = await S.cu2.get("/customers/me");
    assert.strictEqual(prof.data.email, "c2@test.com");
    assert.strictEqual(prof.data.passwordHash, undefined);
    const upd = await S.cu2.patch("/customers/me", { phone: "+914444444444" });
    assert.strictEqual(upd.data.phone, "+914444444444");
    for (const bad of [
      { balance: 1 },
      { role: "admin" },
      { email: "new@x.com" },
      { status: "active" },
      { fullName: "X Y" },
    ]) {
      assert.strictEqual(
        (await S.cu2.patch("/customers/me", bad)).status,
        422,
        JSON.stringify(bad),
      );
    }

    const accounts = await S.cu2.get("/customers/me/accounts");
    assert.ok(accounts.data.every((a) => a.customer._id === S.c2));
    const bal = await S.cu2.get(`/customers/me/accounts/${S.acc2}/balance`);
    assert.strictEqual(
      bal.data.balance,
      (await BankAccount.findById(S.acc2)).balance,
    );
    assert.strictEqual(bal.data.currency.code, "USD");

    const txns = await S.cu2.get(
      "/customers/me/transactions?type=deposit&limit=2",
    );
    assert.strictEqual(txns.data.length, 2);
    const detail = await S.cu2.get(
      `/customers/me/transactions/${txns.data[0]._id}`,
    );
    assert.strictEqual(detail.data.reference, txns.data[0].reference);
    assert.strictEqual(
      (
        await S.cu2.get(
          `/customers/me/transactions?search=${txns.data[0].reference}`,
        )
      ).meta.total,
      1,
    );
    assert.strictEqual(
      (await S.cu2.get("/customers/me/transactions?search=Cash")).meta.total >=
        1,
      true,
    );

    const notes = await S.cu2.get("/notifications");
    assert.ok(notes.meta.unreadCount > 0);
    assert.strictEqual(
      (await S.cu2.patch(`/notifications/${notes.data[0]._id}/read`, {})).data
        .isRead,
      true,
    );
    assert.strictEqual(
      (await S.cu2.patch("/notifications/read-all", {})).status,
      200,
    );
    assert.strictEqual(
      (await S.cu2.get("/notifications?unread=true")).meta.total,
      0,
    );
    assert.strictEqual(
      (await S.cu1.patch(`/notifications/${notes.data[0]._id}/read`, {}))
        .status,
      404,
    ); // not theirs
  },
);

T("customer changes password and old password stops working", async () => {
  const wrong = await S.cu2.post("/auth/change-password", {
    currentPassword: "Wrong123!x",
    newPassword: NEW_PASS,
  });
  assert.strictEqual(wrong.status, 400);
  assert.strictEqual(
    (
      await S.cu2.post("/auth/change-password", {
        currentPassword: PASS,
        newPassword: NEW_PASS,
      })
    ).status,
    200,
  );
  assert.strictEqual((await S.cu2.get("/customers/me")).status, 200); // this session stays alive
  assert.strictEqual(
    (await new Agent(base).login("c2@test.com", PASS, "customer")).status,
    401,
  );
  assert.strictEqual(
    (await new Agent(base).login("c2@test.com", NEW_PASS, "customer")).status,
    200,
  );
});

// ---------------------------------------------------------------- branches / currencies / settings
T(
  "admin branch management: update, duplicate, deactivate, assign employees, lists",
  async () => {
    assert.strictEqual(
      (await S.admin.post("/branches", { name: "Another", code: "PB001" }))
        .status,
      409,
    );
    assert.strictEqual(
      (await S.admin.post("/branches", { name: "Main Branch", code: "ZZ9" }))
        .status,
      409,
    );
    assert.strictEqual(
      (await S.admin.post("/branches", { name: "X", code: "!!" })).status,
      422,
    );
    const up = await S.admin.patch(`/branches/${S.branchA}`, {
      phone: "+915555555555",
      manager: S.emp1,
    });
    assert.strictEqual(up.data.phone, "+915555555555");
    assert.strictEqual(
      (await S.admin.patch(`/branches/${S.branchA}`, { manager: S.c1 })).status,
      400,
    ); // manager must be an employee

    const det = await S.admin.get(`/branches/${S.branchA}`);
    assert.ok(
      det.data.counts.employees >= 2 &&
        det.data.counts.customers >= 2 &&
        det.data.counts.accounts >= 3,
    );
    assert.ok((await S.admin.get("/branches?search=city")).meta.total === 1);
    assert.ok(
      (await S.admin.get(`/branches/${S.branchA}/employees`)).data.every(
        (e) => e.role === "employee",
      ),
    );
    assert.ok(
      (await S.admin.get(`/branches/${S.branchA}/customers`)).meta.total >= 2,
    );
    assert.ok(
      (await S.admin.get(`/branches/${S.branchA}/accounts`)).data.every(
        (a) => a.branch === S.branchA,
      ),
    );

    const as = await S.admin.post(`/branches/${S.branchB}/employees`, {
      employeeIds: [S.emp3],
    });
    assert.strictEqual(as.data.assigned, 1);
    assert.strictEqual(String((await User.findById(S.emp3)).branch), S.branchB);
    await S.admin.post(`/branches/${S.branchA}/employees`, {
      employeeIds: [S.emp3],
    }); // move back
    assert.strictEqual(
      (
        await S.admin.post(`/branches/${S.branchA}/employees`, {
          employeeIds: [S.c1],
        })
      ).status,
      400,
    ); // customers are not employees

    assert.strictEqual(
      (
        await S.admin.patch(`/branches/${S.branchB}/status`, {
          status: "inactive",
        })
      ).data.status,
      "inactive",
    );
    assert.strictEqual((await S.e2.post("/customers", person(50))).status, 409); // cannot register into an inactive branch
    assert.strictEqual(
      (
        await S.admin.post(`/employees`, {
          ...person(51),
          email: "e51@test.com",
          branch: S.branchB,
        })
      ).status,
      409,
    );
    assert.strictEqual(
      (
        await S.admin.patch(`/branches/${S.branchB}/status`, {
          status: "active",
        })
      ).data.status,
      "active",
    );
  },
);

T(
  "currency management: create, update, default, status, protected fields",
  async () => {
    const eur = await S.admin.post("/currencies", {
      code: "EUR",
      name: "Euro",
      symbol: "€",
      exchangeRate: 1.08,
      rateSource: "manual",
    });
    assert.strictEqual(eur.data.isDefault, false);
    assert.ok(eur.data.rateUpdatedAt);
    assert.strictEqual(
      (
        await S.admin.post("/currencies", {
          code: "EUR",
          name: "Dup",
          symbol: "E",
        })
      ).status,
      409,
    );
    assert.strictEqual(
      (
        await S.admin.post("/currencies", {
          code: "EU",
          name: "Bad",
          symbol: "E",
        })
      ).status,
      422,
    );

    assert.strictEqual(
      (
        await S.admin.patch(`/currencies/${S.usd}/status`, {
          status: "inactive",
        })
      ).status,
      409,
    ); // default
    assert.strictEqual(
      (await S.admin.patch(`/currencies/${S.usd}`, { decimals: 0 })).status,
      409,
    ); // accounts use it
    assert.strictEqual(
      (
        await S.admin.patch(`/currencies/${S.usd}`, {
          name: "United States Dollar",
        })
      ).status,
      200,
    );
    assert.strictEqual(
      (await S.admin.patch(`/currencies/${eur.data._id}`, { decimals: 3 })).data
        .decimals,
      3,
    );

    await S.admin.patch(`/currencies/${eur.data._id}/status`, {
      status: "inactive",
    });
    assert.strictEqual(
      (await S.admin.put(`/currencies/${eur.data._id}/default`)).status,
      409,
    ); // inactive cannot be default
    await S.admin.patch(`/currencies/${eur.data._id}/status`, {
      status: "active",
    });
    const def = await S.admin.put(`/currencies/${eur.data._id}/default`);
    assert.strictEqual(def.data.isDefault, true);
    assert.strictEqual(
      (await S.admin.get("/currencies")).data.filter((c) => c.isDefault).length,
      1,
    );
    assert.strictEqual((await S.e1.get("/currencies")).status, 200); // read is open to staff
    assert.strictEqual(
      (await S.admin.put(`/currencies/${S.usd}/default`)).data.isDefault,
      true,
    ); // restore

    // an inactive currency cannot be used for a new account
    await S.admin.patch(`/currencies/${eur.data._id}/status`, {
      status: "inactive",
    });
    assert.strictEqual(
      (
        await S.admin.post("/accounts", {
          customer: S.c1,
          type: "fixed_deposit",
          currency: eur.data._id,
        })
      ).status,
      409,
    );
  },
);

T(
  "currency updates are serialized against stale account-opening validation",
  async () => {
    const currency = await mongoose.model("Currency").findOne({ code: "EUR" });
    assert.ok(currency);

    const customerResponse = await S.admin.post("/customers", {
      ...person(991, { fullName: "Currency Race Customer" }),
      email: "currency-race@test.com",
      branch: S.branchA,
    });
    assert.strictEqual(customerResponse.status, 201);

    const admin = await User.findOne({ email: "admin@test.com" });
    assert.ok(admin);

    await S.admin.patch(`/currencies/${currency._id}/status`, {
      status: "active",
    });
    const staleDecimalsContext = await accountService.prepareAccount(admin, {
      customer: customerResponse.data._id,
      type: "savings",
      currency: String(currency._id),
    });

    const decimalsUpdate = await S.admin.patch(`/currencies/${currency._id}`, {
      decimals: 4,
    });
    assert.strictEqual(decimalsUpdate.status, 200);

    await assert.rejects(
      accountService.insertAccount(staleDecimalsContext, {
        actorId: admin._id,
        actorRole: admin.role,
      }),
      (error) => error.code === "CURRENCY_CHANGED",
    );
    assert.strictEqual(
      await BankAccount.countDocuments({ customer: customerResponse.data._id }),
      0,
    );

    const freshCurrencyContext = await accountService.prepareAccount(admin, {
      customer: customerResponse.data._id,
      type: "savings",
      currency: String(currency._id),
    });
    const deactivate = await S.admin.patch(`/currencies/${currency._id}/status`, {
      status: "inactive",
    });
    assert.strictEqual(deactivate.status, 200);

    await assert.rejects(
      accountService.insertAccount(freshCurrencyContext, {
        actorId: admin._id,
        actorRole: admin.role,
      }),
      (error) => error.code === "CURRENCY_INACTIVE",
    );
    assert.strictEqual(
      await BankAccount.countDocuments({ customer: customerResponse.data._id }),
      0,
    );

  },
);

T("settings and branding: public read, admin write, validation", async () => {
  const pub = await new Agent(base).get("/branding");
  assert.strictEqual(pub.status, 200);
  assert.strictEqual(pub.data.bankName, "Paramount Bank");
  const up = await S.admin.patch("/branding", {
    tagline: "Trust first",
    contactEmail: "HELP@Test.com",
    website: "https://paramount.example",
  });
  assert.strictEqual(up.data.contactEmail, "help@test.com");
  assert.strictEqual(up.data.bankName, "Paramount Bank"); // untouched fields kept
  assert.strictEqual(
    (await S.admin.patch("/branding", { logoUrl: "javascript:alert(1)" }))
      .status,
    422,
  );
  assert.strictEqual(
    (await S.admin.patch("/branding", { hack: 1 })).status,
    422,
  );

  const s = await S.admin.get("/admin/settings");
  assert.strictEqual(s.data.branding, undefined);
  assert.strictEqual(
    (
      await S.admin.patch("/admin/settings", {
        transactionLimits: { maxPerDeposit: -1 },
      })
    ).status,
    422,
  );
  assert.strictEqual(
    (await S.admin.patch("/admin/settings", { security: { lockMinutes: "x" } }))
      .status,
    422,
  );
  const lim = await S.admin.patch("/admin/settings", {
    transactionLimits: { maxPerWithdrawal: 50000 },
  });
  assert.strictEqual(lim.data.transactionLimits.maxPerWithdrawal, 50000);
  assert.strictEqual(lim.data.transactionLimits.maxPerDeposit, 100000000); // sibling untouched
  const over = await S.e1.post(
    "/withdrawals",
    { account: S.acc2, amount: "600" },
    { "Idempotency-Key": key() },
  );
  assert.strictEqual(over.status, 422);
  assert.strictEqual(over.body.code, "LIMIT_EXCEEDED");
  await S.admin.patch("/admin/settings", {
    transactionLimits: { maxPerWithdrawal: 20000000 },
  });
});

T("login lock-out uses the admin setting", async () => {
  await S.admin.patch("/admin/settings", {
    security: { maxLoginAttempts: 2, lockMinutes: 5 },
  });
  const a = new Agent(base);
  await a.login("emp8@test.com", "Bad1234!x", "employee");
  await a.login("emp8@test.com", "Bad1234!x", "employee");
  const locked = await a.login("emp8@test.com", PASS, "employee");
  assert.strictEqual(locked.status, 429);
  assert.strictEqual(locked.body.code, "ACCOUNT_LOCKED");
  await S.admin.patch("/admin/settings", {
    security: { maxLoginAttempts: 5, lockMinutes: 15 },
  });
  await User.updateOne(
    { email: "emp8@test.com" },
    { $unset: { lockUntil: 1 } },
  );
  await require("../models/LoginFailure").deleteMany({}); // lock-outs are now kept per account + IP
});

// ---------------------------------------------------------------- dashboards, audit, activity
T("employee dashboard shows real numbers", async () => {
  const d = await S.e1.get("/employees/me/dashboard");
  assert.strictEqual(d.status, 200);
  assert.ok(d.data.assignedCustomers >= 2);
  assert.ok(d.data.accountsCreated >= 1);
  assert.strictEqual(d.data.todaysDeposits[0].currency, "USD");
  assert.ok(d.data.todaysDeposits[0].total >= 10000 + 1000);
  assert.ok(d.data.todaysWithdrawals[0].count >= 1);
  assert.ok(
    d.data.recentTransactions.length > 0 &&
      d.data.recentTransactions.length <= 5,
  );
  assert.ok(typeof d.data.pendingTasks.customersWithoutAccounts === "number");

  const d3 = await S.e3.get("/employees/me/dashboard"); // no deposit/transaction permission
  assert.deepStrictEqual(d3.data.todaysDeposits, []);
  assert.deepStrictEqual(d3.data.recentTransactions, []);
  const profile = await S.e1.get("/employees/me");
  assert.strictEqual(profile.data.branch.code, "PB001");
  assert.strictEqual((await S.admin.get("/employees/me")).status, 403); // admin is not an employee
});

T("audit logs and employee activity record important actions", async () => {
  const logs = await S.admin.get("/admin/audit-logs?action=account.&limit=50");
  assert.ok(
    logs.data.length >= 3 &&
      logs.data.every((l) => l.action.startsWith("account.")),
  );
  const actions = new Set(
    (await S.admin.get("/admin/audit-logs?limit=100")).data.map(
      (l) => l.action,
    ),
  );
  for (const a of [
    "auth.login",
    "employee.create",
    "employee.set_permissions",
    "customer.register",
    "branch.create",
    "currency.create",
    "transaction.deposit",
    "transaction.withdrawal",
    "settings.update",
    "branding.update",
    "account.frozen",
  ]) {
    assert.ok(actions.has(a), `missing audit action ${a}`);
  }
  const act = await S.admin.get(`/employees/${S.emp1}/activity?limit=50`);
  assert.ok(act.data.length > 0 && act.data.every((l) => l.actor === S.emp1));
  assert.ok(
    (
      await S.admin.get(`/employees/${S.emp1}/activity?action=transaction.`)
    ).data.every((l) => l.action.startsWith("transaction.")),
  );
  const dump = JSON.stringify(
    (await S.admin.get("/admin/audit-logs?limit=100")).data,
  );
  assert.ok(!dump.includes(PASS) && !dump.includes("passwordHash")); // no secrets in logs
});

T("mass assignment and injection attempts are rejected", async () => {
  assert.strictEqual(
    (
      await S.admin.post("/branches", {
        name: "Evil",
        code: "EV1",
        status: "inactive",
        $set: { a: 1 },
      })
    ).status,
    400,
  );
  assert.strictEqual(
    (await S.admin.get("/employees?status[$ne]=active")).status,
    400,
  );
  assert.strictEqual(
    (await S.admin.get("/customers?search[$regex]=.*")).status,
    400,
  );
  const weird = await S.admin.get("/customers?status=active&status=inactive");
  assert.strictEqual(weird.status, 422); // arrays are not valid filters
  const rx = await S.admin.get("/customers?search=.*");
  assert.strictEqual(rx.meta.total, 0); // regex characters are escaped, so ".*" matches nothing
});
