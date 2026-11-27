const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const svc = require('../services/upload.service');

const withFile = (fn, message, status = 201) =>
  asyncHandler(async (req, res) => success(res, await fn(req.user, { ...req.valid, file: req.file }, req), message, status));

exports.uploadDocument = withFile(svc.uploadCustomerDocument, 'Document uploaded');
exports.uploadProfileImage = withFile(svc.uploadProfileImage, 'Profile image updated');
exports.uploadLogo = withFile(svc.uploadLogo, 'Logo updated');
exports.list = asyncHandler(async (req, res) => success(res, await svc.listCustomerDocuments(req.user, req.valid), 'Documents loaded'));
exports.remove = asyncHandler(async (req, res) => success(res, await svc.deleteFile(req.user, req.valid, req), 'File deleted'));

// Private files are always sent as a download (never shown inline), never cached, never sniffed.
exports.download = asyncHandler(async (req, res) => {
  const { buffer, upload } = await svc.downloadFile(req.user, req.valid, req);
  res.set({
    'Content-Type': upload.mimeType,
    'Content-Disposition': `attachment; filename="${upload.originalName}"`,
    'Content-Length': buffer.length,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
  });
  res.send(buffer);
});

// The logo is public (it is shown on the website), but still safe: only PNG/JPEG, nosniff.
exports.logo = asyncHandler(async (req, res) => {
  const { buffer, upload } = await svc.getLogo();
  res.set({ 'Content-Type': upload.mimeType, 'Content-Length': buffer.length, 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'cross-origin' });
  res.send(buffer);
});
