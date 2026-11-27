const { make } = require('../utils/controllerFactory');
const s = require('../services/branch.service');

module.exports = {
  create: make(s.createBranch, 'Branch created', 201),
  list: make(s.listBranches, 'Branches loaded'),
  get: make(s.getBranch, 'Branch loaded'),
  update: make(s.updateBranch, 'Branch updated'),
  setStatus: make(s.setBranchStatus, 'Branch status updated'),
  assignEmployees: make(s.assignEmployees, 'Employees assigned'),
  employees: make(s.branchEmployees, 'Employees loaded'),
  customers: make(s.branchCustomers, 'Customers loaded'),
  accounts: make(s.branchAccounts, 'Accounts loaded'),
};
