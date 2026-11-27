// Seeds the E2E database through the real API: currency, branch, employee, 2 customers, accounts.
// Usage: node e2e/seed.js   (API must run on :8080 with admin@e2e.com already created by utils/seedAdmin.js)
const path = require("path");
const { Agent } = require(path.join(__dirname, "../server/tests/helpers"));
(async () => {
  const base = process.env.E2E_API || "http://localhost:8080/api";
  const admin = new Agent(base);
  let r = await admin.login("admin@e2e.com", "Adm1n!Pass99", "admin");
  if (r.status !== 200) throw new Error("admin login failed " + r.status);
  const must = async (label, p) => { const x = await p; if (x.status >= 300) throw new Error(`${label}: ${x.status} ${JSON.stringify(x.body)}`); return x.data; };
  const inr = await must("currency", admin.post("/currencies", { code: "INR", name: "Indian Rupee", symbol: "₹" }));
  const br = await must("branch", admin.post("/branches", { name: "Prayagraj Main", code: "PRY001" }));
  const emp = await must("employee", admin.post("/employees", { fullName: "Esha Employee", email: "emp@e2e.com", password: "Temp!Pass123x", phone: "+919876500001", dateOfBirth: "1992-03-10", branch: br._id, designation: "Teller" }));
  const mk = (n, email) => must("customer", admin.post("/customers", { fullName: n, email, password: "Temp!Pass123x", phone: "+919876500002", dateOfBirth: "1990-05-15", branch: br._id, assignedEmployee: emp._id }));
  const c1 = await mk("Chandra Customer", "cust1@e2e.com");
  const c2 = await mk("Dev Customer", "cust2@e2e.com");
  const acc = (c, type, opening) => must("account", admin.post("/accounts", { customer: c._id, type, openingBalance: opening, currency: inr._id }));
  const a1 = await acc(c1, "savings", "5000.00");
  const a2 = await acc(c1, "current", "1000.00");
  const a3 = await acc(c2, "savings", "2000.00");
  console.log(JSON.stringify({ inr: inr._id, br: br._id, emp: emp._id, c1: c1._id, c2: c2._id, a1: a1._id, a2: a2._id, a3: a3._id, a1n: a1.accountNumber, a3n: a3.accountNumber }));
})().catch((e) => { console.error(e.message); process.exit(1); });
