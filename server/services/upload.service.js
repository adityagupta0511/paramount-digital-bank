const crypto = require('crypto');
const Upload = require('../models/Upload');
const User = require('../models/User');
const BankSettings = require('../models/BankSettings');
const ApiError = require('../utils/ApiError');
const audit = require('./audit.helpers');
const storage = require('./storage');
const { detectType, cleanFilename, extOf } = require('../utils/files');
const { assertBranchAccess } = require('../utils/scope');
const { getEffectivePermissions, PERMISSIONS: P } = require('../constants/permissions');
const { ROLES } = require('../constants/roles');

const MB = 1024 * 1024;
const MAX_DOCS_PER_CUSTOMER = 20;
// Per kind: allowed file types and max size. No SVG, no HTML, no executables: only these three types are ever stored.
const RULES = {
  identity_document: { mimes: ['application/pdf', 'image/png', 'image/jpeg'], max: 5 * MB },
  address_proof: { mimes: ['application/pdf', 'image/png', 'image/jpeg'], max: 5 * MB },
  profile_document: { mimes: ['application/pdf', 'image/png', 'image/jpeg'], max: 5 * MB },
  profile_image: { mimes: ['image/png', 'image/jpeg'], max: 2 * MB },
  bank_logo: { mimes: ['image/png', 'image/jpeg'], max: 2 * MB },
};
const CUSTOMER_DOC_KINDS = ['identity_document', 'address_proof', 'profile_document'];
const MAX_SIZE = 5 * MB;


const present = (u) => ({ _id: u._id, kind: u.kind, originalName: u.originalName, mimeType: u.mimeType, size: u.size, owner: u.owner, uploadedBy: u.uploadedBy, createdAt: u.createdAt });

// Checks the file CONTENT and stores it under a random name.
async function storeFile({ file, kind, owner, ownerRole, branch, uploadedBy, isPublic = false }) {
  const rule = RULES[kind];
  if (!file || !file.buffer?.length) throw new ApiError(422, 'Choose a file to upload', 'FILE_REQUIRED');
  if (file.size > rule.max) throw new ApiError(413, `File is too large (max ${rule.max / MB} MB for this type)`, 'FILE_TOO_LARGE');

  const detected = detectType(file.buffer);
  if (!detected || !rule.mimes.includes(detected.mime)) {
    throw new ApiError(422, `Only ${rule.mimes.map((m) => m.split('/')[1].toUpperCase()).join(', ')} files are allowed here`, 'FILE_TYPE_NOT_ALLOWED');
  }
  // The name and the type the browser claims must agree with the real content.
  const ext = extOf(file.originalname);
  const okExt = detected.ext === 'jpg' ? ['jpg', 'jpeg'] : [detected.ext];
  if (file.mimetype !== detected.mime || !okExt.includes(ext)) {
    throw new ApiError(422, 'The file content does not match its name or type', 'FILE_TYPE_MISMATCH');
  }

  const storedName = `${crypto.randomBytes(16).toString('hex')}.${detected.ext}`;
  const driver = storage.current();
  try {
    await driver.save({ storedName, buffer: file.buffer, isPublic });
  } catch (err) {
    console.error('File storage failed:', err.message);
    throw new ApiError(502, 'The file could not be stored. Please try again.', 'STORAGE_FAILED');
  }
  try {
    return await Upload.create({
      kind, owner, ownerRole, branch, uploadedBy, isPublic, storage: driver.name,
      originalName: cleanFilename(file.originalname), storedName, mimeType: detected.mime, size: file.size,
      sha256: crypto.createHash('sha256').update(file.buffer).digest('hex'),
    });
  } catch (err) {
    await driver.remove({ storedName, isPublic }).catch(() => {}); // no orphan file if the database write fails
    throw err;
  }
}

const removeFileAndRecord = async (u) => {
  try {
    await storage.forRecord(u).remove(u); // if this fails the record stays, so nothing is orphaned silently
  } catch (err) {
    console.error('File delete failed:', err.message);
    throw new ApiError(502, 'The file could not be deleted. Please try again.', 'STORAGE_FAILED');
  }
  await Upload.deleteOne({ _id: u._id });
};

// ---------- who may do what ----------
function can(actor, perm) { return getEffectivePermissions(actor).includes(perm); }

async function loadCustomerForStaff(actor, customerId, perm) {
  if (!can(actor, perm)) throw ApiError.forbidden('You do not have permission for this action', 'PERMISSION_DENIED');
  const customer = await User.findOne({ _id: customerId, role: ROLES.CUSTOMER });
  if (!customer) throw ApiError.notFound('Customer not found');
  assertBranchAccess(actor, customer); // employee: own branch only (404 otherwise)
  return customer;
}

// May this person open/delete this file? Anyone else gets a 404, never a hint that the file exists.
function canAccess(actor, upload, { forDelete = false } = {}) {
  if (String(upload.owner) === String(actor._id)) return forDelete ? String(upload.uploadedBy) === String(actor._id) : true;
  if (actor.role === ROLES.ADMIN) return forDelete ? can(actor, P.MANAGE_CUSTOMERS) : can(actor, P.VIEW_CUSTOMER_DOCUMENTS);
  if (actor.role === ROLES.EMPLOYEE && upload.ownerRole === ROLES.CUSTOMER && actor.branch && String(upload.branch) === String(actor.branch)) {
    return can(actor, forDelete ? P.MANAGE_ASSIGNED_CUSTOMERS : P.VIEW_CUSTOMER_DOCUMENTS);
  }
  return false;
}

// ---------- customer documents ----------
async function uploadCustomerDocument(actor, { customerId, kind, file }, req) {
  let customer;
  if (actor.role === ROLES.CUSTOMER) customer = actor; // a customer uploads only to his own profile
  else customer = await loadCustomerForStaff(actor, customerId, actor.role === ROLES.ADMIN ? P.MANAGE_CUSTOMERS : P.MANAGE_ASSIGNED_CUSTOMERS);

  if (await Upload.countDocuments({ owner: customer._id, kind: { $in: CUSTOMER_DOC_KINDS } }) >= MAX_DOCS_PER_CUSTOMER) {
    throw ApiError.conflict(`A customer can have at most ${MAX_DOCS_PER_CUSTOMER} documents`, 'TOO_MANY_FILES');
  }
  const u = await storeFile({ file, kind, owner: customer._id, ownerRole: ROLES.CUSTOMER, branch: customer.branch, uploadedBy: actor._id });
  await audit(actor, req, 'upload.document', 'Upload', u._id, { kind, owner: String(customer._id), size: u.size });
  return present(u);
}

async function listCustomerDocuments(actor, { customerId }) {
  let ownerId;
  if (actor.role === ROLES.CUSTOMER) ownerId = actor._id;
  else ownerId = (await loadCustomerForStaff(actor, customerId, P.VIEW_CUSTOMER_DOCUMENTS))._id;
  const docs = await Upload.find({ owner: ownerId, kind: { $in: [...CUSTOMER_DOC_KINDS, 'profile_image'] } }).sort({ createdAt: -1 });
  return docs.map(present);
}

async function downloadFile(actor, { id }, req) {
  const u = await Upload.findById(id);
  if (!u || u.isPublic || !canAccess(actor, u)) throw ApiError.notFound('File not found');
  let buffer;
  try { buffer = await storage.forRecord(u).read(u); } catch { throw ApiError.notFound('File not found'); }
  if (String(u.owner) !== String(actor._id)) await audit(actor, req, 'upload.download', 'Upload', u._id, { owner: String(u.owner) }); // staff access to a customer's file is recorded
  return { buffer, upload: u };
}

async function deleteFile(actor, { id }, req) {
  const u = await Upload.findById(id);
  if (!u || u.isPublic || !canAccess(actor, u, { forDelete: true })) throw ApiError.notFound('File not found');
  await removeFileAndRecord(u);
  await audit(actor, req, 'upload.delete', 'Upload', id, { kind: u.kind, owner: String(u.owner) });
  return { deleted: true };
}

// ---------- profile image (employee or customer, own only) ----------
async function uploadProfileImage(actor, { file }, req) {
  const old = await Upload.findOne({ owner: actor._id, kind: 'profile_image' });
  const u = await storeFile({ file, kind: 'profile_image', owner: actor._id, ownerRole: actor.role, branch: actor.branch, uploadedBy: actor._id });
  if (old) await removeFileAndRecord(old).catch((e) => console.error('Old profile image cleanup failed:', e.message)); // one image per person: the new one replaces the old
  await audit(actor, req, 'upload.profile_image', 'Upload', u._id);
  return present(u);
}

// ---------- bank logo (admin, public) ----------
async function uploadLogo(actor, { file }, req) {
  const old = await Upload.findOne({ kind: 'bank_logo' });
  const u = await storeFile({ file, kind: 'bank_logo', uploadedBy: actor._id, isPublic: true });
  if (old) await removeFileAndRecord(old).catch((e) => console.error('Old logo cleanup failed:', e.message));
  await BankSettings.getSettings();
  await BankSettings.updateOne({ key: 'main' }, { $set: { 'branding.logoUrl': '/api/branding/logo' } });
  await audit(actor, req, 'upload.logo', 'Upload', u._id);
  return present(u);
}

async function getLogo() {
  const u = await Upload.findOne({ kind: 'bank_logo', isPublic: true });
  if (!u) throw ApiError.notFound('No logo has been uploaded');
  let buffer;
  try { buffer = await storage.forRecord(u).read(u); } catch { throw ApiError.notFound('No logo has been uploaded'); }
  return { buffer, upload: u };
}

module.exports = {
  MAX_SIZE, CUSTOMER_DOC_KINDS, uploadCustomerDocument, listCustomerDocuments, downloadFile, deleteFile, uploadProfileImage, uploadLogo, getLogo,
};
