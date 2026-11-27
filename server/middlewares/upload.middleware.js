const multer = require('multer');
const ApiError = require('../utils/ApiError');
const { MAX_SIZE } = require('../services/upload.service');

// Files are read into memory (max 5 MB), checked, and only then written to disk by the service.
const parser = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_SIZE, files: 1, fields: 5, fieldSize: 1024 } }).single('file');

module.exports = (req, res, next) =>
  parser(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(413, 'File is too large', 'FILE_TOO_LARGE'));
    if (err.name === 'MulterError') return next(new ApiError(400, 'Upload failed. Send one file in the "file" field.', 'UPLOAD_ERROR'));
    return next(err);
  });
