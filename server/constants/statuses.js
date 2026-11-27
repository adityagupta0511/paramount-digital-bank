const USER_STATUS = Object.freeze({ ACTIVE: "active", INACTIVE: "inactive" });

const ACCOUNT_STATUS = Object.freeze({
  PENDING: "pending",
  ACTIVE: "active",
  FROZEN: "frozen",
  INACTIVE: "inactive",
});

const ACCOUNT_TYPES = Object.freeze(["savings", "current", "fixed_deposit"]);

const TRANSACTION_TYPE = Object.freeze({
  DEPOSIT: "deposit",
  WITHDRAWAL: "withdrawal",
  TRANSFER_DEBIT: "transfer_debit",
  TRANSFER_CREDIT: "transfer_credit",
  REVERSAL: "reversal",
  ADJUSTMENT: "adjustment",
});

const TRANSACTION_STATUS = Object.freeze({
  COMPLETED: "completed",
  REVERSED: "reversed",
});

const GENERIC_STATUS = Object.freeze({
  ACTIVE: "active",
  INACTIVE: "inactive",
});

const APPROVAL_TYPE = Object.freeze({
  DEPOSIT: "deposit",
  WITHDRAWAL: "withdrawal",
  ACCOUNT_OPENING: "account_opening",
  REVERSAL: "reversal",
  ADJUSTMENT: "adjustment",
});
const APPROVAL_STATUS = Object.freeze({
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
  CANCELLED: "cancelled",
});
const UPLOAD_KIND = Object.freeze([
  "identity_document",
  "address_proof",
  "profile_document",
  "profile_image",
  "bank_logo",
]);

module.exports = {
  APPROVAL_TYPE,
  APPROVAL_STATUS,
  UPLOAD_KIND,
  USER_STATUS,
  ACCOUNT_STATUS,
  ACCOUNT_TYPES,
  TRANSACTION_TYPE,
  TRANSACTION_STATUS,
  GENERIC_STATUS,
};
