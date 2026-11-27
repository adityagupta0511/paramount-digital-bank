const User = require("../models/User");
const BankAccount = require("../models/BankAccount");
const ApiError = require("../utils/ApiError");
const pick = require("../utils/pick");
const audit = require("./audit.helpers");
const branchService = require("./branch.service");
const accountService = require("./account.service");
const transactionService = require("./transaction.service");
const { notify, notifyAdmins } = require("./notification.service");
const {
  createWithCode,
  generateCustomerNumber,
} = require("../utils/generators");
const {
  paginate,
  searchRegex,
  str,
  dateRange,
} = require("../utils/pagination");
const { branchScope, assertBranchAccess } = require("../utils/scope");
const { ROLES } = require("../constants/roles");
const { USER_STATUS, ACCOUNT_STATUS } = require("../constants/statuses");
const {
  CUSTOMER_UPDATE_ADMIN,
  CUSTOMER_UPDATE_EMPLOYEE,
  PROFILE_FIELDS,
} = require("../validators/user.validator");

const POPULATE = [
  { path: "branch", select: "name code status" },
  { path: "assignedEmployee", select: "fullName employeeCode" },
];

// Loads a customer the actor is allowed to see. Wrong branch = 404.
async function findCustomer(actor, id) {
  const user = await User.findOne({ _id: id, role: ROLES.CUSTOMER }).populate(
    POPULATE,
  );
  if (!user) throw ApiError.notFound("Customer not found");
  assertBranchAccess(actor, user);
  return user;
}

async function assertValidAssignee(employeeId, branchId) {
  if (!employeeId) return;
  const emp = await User.findOne({
    _id: employeeId,
    role: ROLES.EMPLOYEE,
    status: USER_STATUS.ACTIVE,
  });
  if (!emp)
    throw ApiError.badRequest(
      "Assigned employee not found or inactive",
      "INVALID_EMPLOYEE",
    );
  if (String(emp.branch) !== String(branchId))
    throw ApiError.badRequest(
      "Assigned employee must belong to the customer's branch",
      "EMPLOYEE_BRANCH_MISMATCH",
    );
}

async function registerCustomer(actor, data, req) {
  const isEmployee = actor.role === ROLES.EMPLOYEE;
  const branchId = isEmployee ? actor.branch : data.branch;
  if (!branchId)
    throw new ApiError(
      422,
      isEmployee ? "You are not assigned to a branch" : "Branch is required",
      "BRANCH_REQUIRED",
    );
  await branchService.getActiveBranch(branchId);

  const assignedEmployee = isEmployee ? actor._id : data.assignedEmployee;
  await assertValidAssignee(assignedEmployee, branchId);

  const user = await createWithCode(
    User,
    {
      role: ROLES.CUSTOMER,
      ...pick(data, [
        "fullName",
        "email",
        "username",
        "phone",
        "dateOfBirth",
        "address",
      ]),
      branch: branchId,
      assignedEmployee,
      passwordHash: await User.hashPassword(data.password),
      mustChangePassword: true,
      createdBy: actor._id,
    },
    "customerNumber",
    generateCustomerNumber,
  );

  await audit(actor, req, "customer.register", "User", user._id, {
    customerNumber: user.customerNumber,
    branch: String(branchId),
  });
  await notifyAdmins(
    {
      title: "New customer",
      message: `${user.fullName} was registered (${user.customerNumber}).`,
      type: "info",
    },
    actor._id,
  );
  if (assignedEmployee && String(assignedEmployee) !== String(actor._id)) {
    await notify(assignedEmployee, {
      title: "New assigned customer",
      message: `${user.fullName} was assigned to you.`,
    });
  }
  return user.populate(POPULATE);
}

async function listCustomers(actor, q) {
  const filter = {
    role: ROLES.CUSTOMER,
    ...branchScope(actor),
    ...dateRange(q),
  };
  if (str(q.status)) filter.status = q.status;
  if (str(q.branch) && actor.role === ROLES.ADMIN) filter.branch = q.branch;
  if (str(q.assignedEmployee)) filter.assignedEmployee = q.assignedEmployee;
  if (q.assignedToMe === true && actor.role === ROLES.EMPLOYEE)
    filter.assignedEmployee = actor._id;
  const rx = searchRegex(q.search);
  if (rx)
    filter.$or = [
      { fullName: rx },
      { email: rx },
      { customerNumber: rx },
      { username: rx },
      { phone: rx },
    ];
  return paginate(User, filter, q, {
    sortable: ["fullName", "createdAt", "customerNumber"],
    populate: POPULATE,
  });
}

const getCustomer = (actor, { id }) => findCustomer(actor, id);

async function updateCustomer(actor, { id, ...data }, req) {
  const user = await findCustomer(actor, id);
  const allowed =
    actor.role === ROLES.ADMIN
      ? CUSTOMER_UPDATE_ADMIN
      : CUSTOMER_UPDATE_EMPLOYEE; // second line of defence after the route check
  const changes = pick(data, allowed);

  const newBranch =
    changes.branch && String(changes.branch) !== String(user.branch?._id)
      ? changes.branch
      : null;
  if (newBranch) {
    await branchService.getActiveBranch(newBranch);
    if (
      await BankAccount.exists({
        customer: user._id,
        status: { $ne: ACCOUNT_STATUS.INACTIVE },
      })
    ) {
      throw ApiError.conflict(
        "A customer with open accounts cannot be moved to another branch",
        "CUSTOMER_HAS_ACCOUNTS",
      );
    }
  }
  if (changes.assignedEmployee)
    await assertValidAssignee(
      changes.assignedEmployee,
      changes.branch || user.branch._id,
    );

  user.set(changes);
  await user.save();
  await audit(actor, req, "customer.update", "User", id, {
    fields: Object.keys(changes),
  });
  return user.populate(POPULATE);
}

async function setCustomerStatus(actor, { id, status }, req) {
  const user = await findCustomer(actor, id);
  user.status = status;
  if (status === USER_STATUS.INACTIVE) user.tokenVersion += 1; // log them out now
  await user.save();
  await audit(
    actor,
    req,
    `customer.${status === "active" ? "activate" : "deactivate"}`,
    "User",
    id,
  );
  return user;
}

async function customerAccounts(actor, { id, ...q }) {
  await findCustomer(actor, id);
  return accountService.listAccounts(actor, { ...q, customer: id });
}

async function customerTransactions(actor, { id, ...q }) {
  await findCustomer(actor, id);
  return transactionService.listFiltered(actor, q, { customer: id });
}

// ---------- the customer's own data ----------
async function getMyProfile(actor) {
  return findCustomer({ role: ROLES.ADMIN }, actor._id); // loads own record (no branch check needed for self)
}

async function updateMyProfile(actor, data, req) {
  const user = await findCustomer({ role: ROLES.ADMIN }, actor._id);
  const changes = pick(data, PROFILE_FIELDS); // phone + address only
  user.set(changes);
  await user.save();
  await audit(actor, req, "customer.update_profile", "User", actor._id, {
    fields: Object.keys(changes),
  });
  return user;
}

async function myAccounts(actor, q) {
  const result = await paginate(BankAccount, { customer: actor._id }, q, {
    sortable: ["createdAt", "balance", "openedAt"],
    populate: accountService.POPULATE,
  });
  return {
    items: result.items.map(accountService.presentAccount),
    meta: result.meta,
  };
}

// req.resource was loaded and ownership-checked by verifyResourceOwnership.
async function myAccount(_actor, _v, req) {
  await req.resource.populate(accountService.POPULATE);
  return accountService.presentAccount(req.resource);
}

async function myBalance(_actor, _v, req) {
  await req.resource.populate("currency");
  const a = accountService.presentAccount(req.resource);
  return {
    accountNumber: a.accountNumber,
    status: a.status,
    balance: a.balance,
    balanceFormatted: a.balanceFormatted,
    currency: a.currency,
    asOf: new Date(),
  };
}

const myTransactions = (actor, q) =>
  transactionService.listTransactions(actor, q);
const myTransaction = (actor, v) => transactionService.getTransaction(actor, v);

module.exports = {
  registerCustomer,
  listCustomers,
  getCustomer,
  updateCustomer,
  setCustomerStatus,
  customerAccounts,
  customerTransactions,
  getMyProfile,
  updateMyProfile,
  myAccounts,
  myAccount,
  myBalance,
  myTransactions,
  myTransaction,
};
