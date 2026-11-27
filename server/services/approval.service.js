const ApprovalRequest = require('../models/ApprovalRequest');
const ApiError = require('../utils/ApiError');
const audit = require('./audit.helpers');
const { notify, notifyAdmins } = require('./notification.service');
const { runInTransaction } = require('../utils/db');
const { paginate, str, dateRange } = require('../utils/pagination');
const { ROLES } = require('../constants/roles');
const { APPROVAL_STATUS } = require('../constants/statuses');

const POPULATE = [
  { path: 'requester', select: 'fullName role employeeCode' },
  { path: 'reviewer', select: 'fullName role' },
  { path: 'account', select: 'accountNumber type' },
  { path: 'currency', select: 'code symbol decimals' },
];

// ---------- maker: create a request ----------
async function createRequest({ actor, type, payload, summary, reason, account, customer, amount, currency, branch, idempotencyKey }, req) {
  let doc;
  try {
    doc = await ApprovalRequest.create({
      type, payload, summary, reason, account, customer, amount, currency, idempotencyKey,
      requester: actor._id, requesterRole: actor.role, branch: branch || actor.branch,
    });
  } catch (err) {
    // The same employee sent the same Idempotency-Key at the same moment: return the first request.
    if (err.code === 11000 && err.keyPattern && 'idempotencyKey' in err.keyPattern) {
      const existing = await ApprovalRequest.findOne({ requester: actor._id, idempotencyKey });
      if (existing) return { approval: existing, queued: true, replayed: true };
    }
    throw err;
  }
  await audit(actor, req, 'approval.request', 'ApprovalRequest', doc._id, { type, summary });
  await notifyAdmins({ title: 'Approval needed', message: summary, type: 'warning' }, actor._id);
  return { approval: doc, queued: true, replayed: false };
}

// Same Idempotency-Key as an earlier request? Return that request instead of creating another.
async function findReplay(actor, idempotencyKey, { type, account, amount }) {
  if (!idempotencyKey) return null;
  const existing = await ApprovalRequest.findOne({ requester: actor._id, idempotencyKey });
  if (!existing) return null;
  const same = existing.type === type && existing.payload.account === account && existing.payload.amount === amount;
  if (!same) throw ApiError.conflict('This Idempotency-Key was already used for a different request', 'IDEMPOTENCY_CONFLICT');
  return { approval: existing, queued: true, replayed: true };
}

// ---------- reading ----------
async function listRequests(actor, q) {
  const filter = { ...dateRange(q) };
  if (actor.role !== ROLES.ADMIN) filter.requester = actor._id; // employees see only their own requests
  else if (str(q.requester)) filter.requester = q.requester;
  if (str(q.status)) filter.status = q.status;
  if (str(q.type)) filter.type = q.type;
  return paginate(ApprovalRequest, filter, q, { sortable: ['createdAt', 'amount'], populate: POPULATE });
}

async function getRequest(actor, { id }) {
  const filter = { _id: id };
  if (actor.role !== ROLES.ADMIN) filter.requester = actor._id;
  const doc = await ApprovalRequest.findOne(filter).populate(POPULATE);
  if (!doc) throw ApiError.notFound('Approval request not found');
  return doc;
}

// ---------- checker: approve ----------
async function approve(actor, { id, note }, req) {
  const executors = require('./approval.executors'); // loaded here to avoid a circular import

  const request = await ApprovalRequest.findById(id);
  if (!request) throw ApiError.notFound('Approval request not found');
  if (String(request.requester) === String(actor._id)) throw ApiError.forbidden('You cannot approve your own request', 'SELF_APPROVAL');
  if (request.status !== APPROVAL_STATUS.PENDING) throw ApiError.conflict('This request was already reviewed', 'ALREADY_REVIEWED');

  let outcome;
  try {
    // Claim + execute in ONE database transaction:
    //  - two admins approving at the same moment: only one claim succeeds, the other gets ALREADY_REVIEWED
    //  - if the money movement fails, the claim is rolled back and the request stays pending
    outcome = await runInTransaction(async (session) => {
      const claimed = await ApprovalRequest.findOneAndUpdate(
        { _id: id, status: APPROVAL_STATUS.PENDING },
        { status: APPROVAL_STATUS.APPROVED, reviewer: actor._id, reviewedAt: new Date(), reviewNote: note },
        { new: true, session }
      );
      if (!claimed) throw ApiError.conflict('This request was already reviewed', 'ALREADY_REVIEWED');
      const { result, after } = await executors[claimed.type](session, claimed, actor);
      claimed.result = result;
      claimed.markModified('result');
      await claimed.save({ session });
      return { claimed, after };
    });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern && 'reversalOf' in err.keyPattern) throw ApiError.conflict('This transaction was already reversed', 'ALREADY_REVERSED');
    throw err;
  }

  const { claimed, after } = outcome;
  await audit(actor, req, 'approval.approve', 'ApprovalRequest', id, { type: claimed.type, requester: String(claimed.requester), result: claimed.result });
  if (after) await after(); // notifications to customers (after the commit; they can never undo money movement)
  await notify(claimed.requester, {
    title: 'Request approved', message: `Your request was approved: ${claimed.summary}`, type: 'success',
    emailText: 'One of your requests was approved and has been processed.',
  });
  return claimed.populate(POPULATE);
}

// ---------- checker: reject ----------
async function reject(actor, { id, reason }, req) {
  const request = await ApprovalRequest.findById(id);
  if (!request) throw ApiError.notFound('Approval request not found');
  if (String(request.requester) === String(actor._id)) throw ApiError.forbidden('You cannot review your own request', 'SELF_APPROVAL');

  const updated = await ApprovalRequest.findOneAndUpdate(
    { _id: id, status: APPROVAL_STATUS.PENDING },
    { status: APPROVAL_STATUS.REJECTED, reviewer: actor._id, reviewedAt: new Date(), reviewNote: reason },
    { new: true }
  );
  if (!updated) throw ApiError.conflict('This request was already reviewed', 'ALREADY_REVIEWED');

  await audit(actor, req, 'approval.reject', 'ApprovalRequest', id, { type: updated.type, reason });
  await notify(updated.requester, {
    title: 'Request rejected', message: `Your request was rejected: ${updated.summary}. Reason: ${reason}`, type: 'warning',
    emailText: 'One of your requests was rejected. Please log in to read the reason.',
  });
  return updated.populate(POPULATE);
}

// ---------- maker: withdraw own pending request ----------
async function cancel(actor, { id }, req) {
  const updated = await ApprovalRequest.findOneAndUpdate(
    { _id: id, requester: actor._id, status: APPROVAL_STATUS.PENDING },
    { status: APPROVAL_STATUS.CANCELLED, reviewedAt: new Date() },
    { new: true }
  );
  if (!updated) throw ApiError.conflict('Only your own pending requests can be cancelled', 'CANNOT_CANCEL');
  await audit(actor, req, 'approval.cancel', 'ApprovalRequest', id);
  return updated;
}

module.exports = { createRequest, findReplay, listRequests, getRequest, approve, reject, cancel };
