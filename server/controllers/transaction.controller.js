const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { make } = require("../utils/controllerFactory");
const s = require("../services/transaction.service");

// A repeated request (same Idempotency-Key) returns the first result with 200 and meta.replayed = true.
const money = (fn, message) =>
  asyncHandler(async (req, res) => {
    const r = await fn(req.user, req.valid, req);
    if (r.queued)
      return success(
        res,
        r.approval,
        "Sent for approval. The money moves only after an admin approves it.",
        202,
        { queued: true, replayed: !!r.replayed },
      );
    if (r.replayed)
      return success(
        res,
        r.transaction,
        "Already processed (duplicate request)",
        200,
        { replayed: true },
      );
    return success(res, r.transaction, message, 201, { replayed: false });
  });

module.exports = {
  deposit: money(s.deposit, "Deposit successful"),
  withdraw: money(s.withdraw, "Withdrawal successful"),
  listDeposits: make(s.listDeposits, "Deposits loaded"),
  listWithdrawals: make(s.listWithdrawals, "Withdrawals loaded"),
  list: make(s.listTransactions, "Transactions loaded"),
  get: make(s.getTransaction, "Transaction loaded"),
};
