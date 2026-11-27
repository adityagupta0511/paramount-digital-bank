const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const { make } = require('../utils/controllerFactory');
const approvals = require('../services/approval.service');
const reversals = require('../services/reversal.service');

// Creating a reversal / adjustment never changes money. It creates a request (202) for ANOTHER admin to approve.
const queued = (fn, message) =>
  asyncHandler(async (req, res) => {
    const r = await fn(req.user, req.valid, req);
    success(res, r.approval, message, 202, { queued: true, replayed: !!r.replayed });
  });

module.exports = {
  list: make(approvals.listRequests, 'Approval requests loaded'),
  get: make(approvals.getRequest, 'Approval request loaded'),
  approve: make(approvals.approve, 'Request approved and executed'),
  reject: make(approvals.reject, 'Request rejected'),
  cancel: make(approvals.cancel, 'Request cancelled'),
  reverseTransaction: queued(reversals.requestTransactionReversal, 'Reversal sent for approval by another admin'),
  reverseTransfer: queued(reversals.requestTransferReversal, 'Reversal sent for approval by another admin'),
  adjustAccount: queued(reversals.requestAdjustment, 'Adjustment sent for approval by another admin'),
};
