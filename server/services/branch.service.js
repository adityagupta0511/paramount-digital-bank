const Branch = require('../models/Branch');
const User = require('../models/User');
const BankAccount = require('../models/BankAccount');
const ApiError = require('../utils/ApiError');
const pick = require('../utils/pick');
const audit = require('./audit.helpers');
const { paginate, searchRegex, str } = require('../utils/pagination');
const { ROLES } = require('../constants/roles');
const { GENERIC_STATUS } = require('../constants/statuses');
const { BRANCH_FIELDS } = require('../validators/branch.validator');

const MANAGER_POPULATE = { path: 'manager', select: 'fullName employeeCode' };

async function getBranchOrThrow(id) {
  const branch = await Branch.findById(id);
  if (!branch) throw ApiError.notFound('Branch not found');
  return branch;
}

// Used by other services before they attach anything to a branch.
async function getActiveBranch(id) {
  const branch = await getBranchOrThrow(id);
  if (branch.status !== GENERIC_STATUS.ACTIVE) throw ApiError.conflict('This branch is inactive', 'BRANCH_INACTIVE');
  return branch;
}

async function assertValidManager(managerId) {
  if (!managerId) return;
  const m = await User.findOne({ _id: managerId, role: ROLES.EMPLOYEE });
  if (!m) throw ApiError.badRequest('Manager must be an existing employee', 'INVALID_MANAGER');
}

async function createBranch(actor, data, req) {
  await assertValidManager(data.manager);
  const branch = await Branch.create({ ...pick(data, BRANCH_FIELDS) });
  await audit(actor, req, 'branch.create', 'Branch', branch._id, { code: branch.code });
  return branch;
}

async function listBranches(_actor, q) {
  const filter = {};
  if (str(q.status)) filter.status = q.status;
  const rx = searchRegex(q.search);
  if (rx) filter.$or = [{ name: rx }, { code: rx }];
  return paginate(Branch, filter, q, { sortable: ['name', 'code', 'createdAt'], defaultSort: 'name', populate: [MANAGER_POPULATE] });
}

async function getBranch(_actor, { id }) {
  const branch = await getBranchOrThrow(id);
  await branch.populate(MANAGER_POPULATE);
  const [employees, customers, accounts] = await Promise.all([
    User.countDocuments({ role: ROLES.EMPLOYEE, branch: id }),
    User.countDocuments({ role: ROLES.CUSTOMER, branch: id }),
    BankAccount.countDocuments({ branch: id }),
  ]);
  return { ...branch.toJSON(), counts: { employees, customers, accounts } };
}

async function updateBranch(actor, { id, ...data }, req) {
  const branch = await getBranchOrThrow(id);
  await assertValidManager(data.manager);
  branch.set(pick(data, BRANCH_FIELDS));
  await branch.save();
  await audit(actor, req, 'branch.update', 'Branch', id, { fields: Object.keys(pick(data, BRANCH_FIELDS)) });
  return branch;
}

async function setBranchStatus(actor, { id, status }, req) {
  const branch = await getBranchOrThrow(id);
  branch.status = status;
  await branch.save();
  await audit(actor, req, `branch.${status === 'active' ? 'activate' : 'deactivate'}`, 'Branch', id);
  return branch;
}

async function assignEmployees(actor, { id, employeeIds }, req) {
  const branch = await getActiveBranch(id);
  const found = await User.find({ _id: { $in: employeeIds }, role: ROLES.EMPLOYEE }).select('_id');
  if (found.length !== employeeIds.length) throw ApiError.badRequest('One or more employees were not found', 'EMPLOYEE_NOT_FOUND');
  await User.updateMany({ _id: { $in: employeeIds } }, { branch: branch._id });
  await audit(actor, req, 'branch.assign_employees', 'Branch', id, { employeeIds });
  return { branch: branch._id, assigned: employeeIds.length };
}

async function branchEmployees(_actor, { id, ...q }) {
  await getBranchOrThrow(id);
  return paginate(User, { role: ROLES.EMPLOYEE, branch: id }, q, { sortable: ['fullName', 'createdAt'] });
}

async function branchCustomers(_actor, { id, ...q }) {
  await getBranchOrThrow(id);
  return paginate(User, { role: ROLES.CUSTOMER, branch: id }, q, { sortable: ['fullName', 'createdAt'] });
}

async function branchAccounts(_actor, { id, ...q }) {
  await getBranchOrThrow(id);
  return paginate(BankAccount, { branch: id }, q, {
    sortable: ['createdAt', 'balance', 'accountNumber'],
    populate: [{ path: 'customer', select: 'fullName customerNumber' }, { path: 'currency', select: 'code symbol decimals' }],
  });
}

module.exports = {
  getActiveBranch, createBranch, listBranches, getBranch, updateBranch, setBranchStatus,
  assignEmployees, branchEmployees, branchCustomers, branchAccounts,
};
