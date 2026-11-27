
const { ROLES } = require("./roles");

const PERMISSIONS = Object.freeze({
  // Admin permissions
  MANAGE_EMPLOYEES: "manage_employees",
  MANAGE_CUSTOMERS: "manage_customers",
  MANAGE_ACCOUNTS: "manage_accounts",
  MANAGE_TRANSACTIONS: "manage_transactions",
  MANAGE_BRANCHES: "manage_branches",
  MANAGE_CURRENCIES: "manage_currencies",
  MANAGE_BRANDING: "manage_branding",
  MANAGE_SETTINGS: "manage_settings",
  VIEW_REPORTS: "view_reports",
  APPROVE_REQUESTS: "approve_requests",
  MANAGE_CONTACT_ENQUIRIES: "manage_contact_enquiries",

  // Employee permissions
  MANAGE_ASSIGNED_CUSTOMERS: "manage_assigned_customers",
  CREATE_ACCOUNTS: "create_accounts",
  PROCESS_DEPOSITS: "process_deposits",
  PROCESS_WITHDRAWALS: "process_withdrawals",
  VIEW_ASSIGNED_TRANSACTIONS: "view_assigned_transactions",
  VIEW_CUSTOMER_DOCUMENTS: "view_customer_documents",
  MANAGE_ASSIGNED_CONTACT_ENQUIRIES:
    "manage_assigned_contact_enquiries",

  // Customer permissions
  VIEW_OWN_ACCOUNT: "view_own_account",
  TRANSFER_OWN_FUNDS: "transfer_own_funds",
  VIEW_OWN_TRANSACTIONS: "view_own_transactions",
  MANAGE_OWN_PROFILE: "manage_own_profile",
  VIEW_OWN_CONTACT_ENQUIRIES: "view_own_contact_enquiries",
});

const ROLE_PERMISSIONS = Object.freeze({
  // Admin: Full access
  [ROLES.ADMIN]: [
    PERMISSIONS.MANAGE_EMPLOYEES,
    PERMISSIONS.MANAGE_CUSTOMERS,
    PERMISSIONS.MANAGE_ACCOUNTS,
    PERMISSIONS.MANAGE_TRANSACTIONS,
    PERMISSIONS.MANAGE_BRANCHES,
    PERMISSIONS.MANAGE_CURRENCIES,
    PERMISSIONS.MANAGE_BRANDING,
    PERMISSIONS.MANAGE_SETTINGS,
    PERMISSIONS.VIEW_REPORTS,
    PERMISSIONS.VIEW_CUSTOMER_DOCUMENTS,
    PERMISSIONS.PROCESS_DEPOSITS,
    PERMISSIONS.PROCESS_WITHDRAWALS,
    PERMISSIONS.APPROVE_REQUESTS,
    PERMISSIONS.MANAGE_CONTACT_ENQUIRIES,
  ],

  // Employee: Permissions Admin is allowed to assign
  [ROLES.EMPLOYEE]: [
    PERMISSIONS.MANAGE_ASSIGNED_CUSTOMERS,
    PERMISSIONS.CREATE_ACCOUNTS,
    PERMISSIONS.PROCESS_DEPOSITS,
    PERMISSIONS.PROCESS_WITHDRAWALS,
    PERMISSIONS.VIEW_ASSIGNED_TRANSACTIONS,
    PERMISSIONS.VIEW_CUSTOMER_DOCUMENTS,
    PERMISSIONS.MANAGE_ASSIGNED_CONTACT_ENQUIRIES,
  ],

  // Customer: Own data access only
  [ROLES.CUSTOMER]: [
    PERMISSIONS.VIEW_OWN_ACCOUNT,
    PERMISSIONS.TRANSFER_OWN_FUNDS,
    PERMISSIONS.VIEW_OWN_TRANSACTIONS,
    PERMISSIONS.MANAGE_OWN_PROFILE,
    PERMISSIONS.VIEW_OWN_CONTACT_ENQUIRIES,
  ],
});

// Default permissions given to a new employee.
// Admin can change these permissions later.
const DEFAULT_EMPLOYEE_PERMISSIONS = [
  PERMISSIONS.MANAGE_ASSIGNED_CUSTOMERS,
  PERMISSIONS.CREATE_ACCOUNTS,
  PERMISSIONS.PROCESS_DEPOSITS,
  PERMISSIONS.PROCESS_WITHDRAWALS,
  PERMISSIONS.VIEW_ASSIGNED_TRANSACTIONS,
  PERMISSIONS.MANAGE_ASSIGNED_CONTACT_ENQUIRIES,
];

/**
 * Returns the effective permissions of a user.
 *
 * Admin:
 *   Gets all fixed admin permissions.
 *
 * Employee:
 *   Gets only permissions assigned by Admin
 *   and allowed in ROLE_PERMISSIONS.
 *
 * Customer:
 *   Gets only fixed customer permissions.
 */
function getEffectivePermissions(user) {
  if (!user) return [];

  if (user.role === ROLES.EMPLOYEE) {
    const allowedPermissions = new Set(
      ROLE_PERMISSIONS[ROLES.EMPLOYEE],
    );

    return (user.permissions || []).filter((permission) =>
      allowedPermissions.has(permission),
    );
  }

  return ROLE_PERMISSIONS[user.role] || [];
}

module.exports = {
  PERMISSIONS,
  ROLE_PERMISSIONS,
  DEFAULT_EMPLOYEE_PERMISSIONS,
  getEffectivePermissions,
};
