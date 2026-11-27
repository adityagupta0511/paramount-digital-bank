const crypto = require('crypto');
const AccountApplication = require('../models/AccountApplication');
const ApiError = require('../utils/ApiError');
const { paginate, str } = require('../utils/pagination');
const audit = require('./audit.helpers');

async function submitApplication(_actor, data, req) {
  const application = await AccountApplication.create({
    applicationNumber: `APP${crypto.randomInt(1000000000, 10000000000)}`,
    ...data,
  });
  await audit(undefined, req, 'account_application.submit', 'AccountApplication', application._id, { applicationNumber: application.applicationNumber });
  return application;
}

async function listApplications(_actor, query) {
  const filter = {};
  if (str(query.status)) filter.status = query.status;
  if (str(query.search)) {
    const escaped = str(query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp(escaped, 'i');
    filter.$or = [{ applicationNumber: rx }, { fullName: rx }, { email: rx }, { phone: rx }];
  }
  return paginate(AccountApplication, filter, query, { sortable: ['createdAt', 'fullName', 'status'] });
}

async function getApplication(_actor, { id }) {
  const application = await AccountApplication.findById(id);
  if (!application) throw ApiError.notFound('Account application not found');
  return application;
}

async function updateApplication(actor, { id, status, reviewNote }, req) {
  const application = await AccountApplication.findById(id);
  if (!application) throw ApiError.notFound('Account application not found');
  if (['approved', 'rejected'].includes(application.status)) {
    throw ApiError.conflict('This application has already been finalized', 'APPLICATION_FINALIZED');
  }
  application.status = status;
  application.reviewNote = reviewNote;
  application.reviewedBy = actor._id;
  application.reviewedAt = new Date();
  await application.save();
  await audit(actor, req, `account_application.${status}`, 'AccountApplication', application._id, { applicationNumber: application.applicationNumber });
  return application;
}

module.exports = { submitApplication, listApplications, getApplication, updateApplication };
