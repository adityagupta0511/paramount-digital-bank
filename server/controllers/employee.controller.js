const { make } = require("../utils/controllerFactory");
const s = require("../services/employee.service");
const dashboard = require("../services/dashboard.service");

module.exports = {
  create: make(s.createEmployee, "Employee created", 201),
  list: make(s.listEmployees, "Employees loaded"),
  get: make(s.getEmployee, "Employee loaded"),
  update: make(s.updateEmployee, "Employee updated"),
  setStatus: make(s.setEmployeeStatus, "Employee status updated"),
  assignBranch: make(s.assignBranch, "Branch assigned"),
  setPermissions: make(s.setPermissions, "Permissions updated"),
  resetPassword: make(s.resetEmployeePassword, "Password reset"),
  activity: make(s.employeeActivity, "Activity loaded"),
  myProfile: make(s.getMyProfile, "Profile loaded"),
  updateMyProfile: make(s.updateMyProfile, "Profile updated"),
  myDashboard: make(dashboard.employeeDashboard, "Dashboard loaded"),
};
