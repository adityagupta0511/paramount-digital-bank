const ROLES = Object.freeze({
  ADMIN: "admin",
  EMPLOYEE: "employee",
  CUSTOMER: "customer",
});

const ROLE_LIST = Object.values(ROLES);

module.exports = { ROLES, ROLE_LIST };
