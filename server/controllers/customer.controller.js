const { make } = require("../utils/controllerFactory");
const s = require("../services/customer.service");
const dashboard = require("../services/dashboard.service");

module.exports = {
  register: make(s.registerCustomer, "Customer registered", 201),
  list: make(s.listCustomers, "Customers loaded"),
  get: make(s.getCustomer, "Customer loaded"),
  update: make(s.updateCustomer, "Customer updated"),
  setStatus: make(s.setCustomerStatus, "Customer status updated"),
  accounts: make(s.customerAccounts, "Accounts loaded"),
  transactions: make(s.customerTransactions, "Transactions loaded"),
  myDashboard: make(dashboard.customerDashboard, "Dashboard loaded"),
  myProfile: make(s.getMyProfile, "Profile loaded"),
  updateMyProfile: make(s.updateMyProfile, "Profile updated"),
  myAccounts: make(s.myAccounts, "Accounts loaded"),
  myAccount: make(s.myAccount, "Account loaded"),
  myBalance: make(s.myBalance, "Balance loaded"),
  myTransactions: make(s.myTransactions, "Transactions loaded"),
  myTransaction: make(s.myTransaction, "Transaction loaded"),
};
