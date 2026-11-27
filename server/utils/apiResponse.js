 // One response shape for the whole API.
exports.success = (res, data = null, message = 'OK', statusCode = 200, meta = undefined) => {
  const body = { success: true, message, data };

  if (meta) body.meta = meta;

  return res.status(statusCode).json(body);
};

exports.paginationMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

// Lists come back as { items, meta }. Everything else is sent as data.
exports.send = (res, result, message = 'OK', statusCode = 200) =>
  result && Array.isArray(result.items) && result.meta
    ? exports.success(res, result.items, message, statusCode, result.meta)
    : exports.success(res, result === undefined ? null : result, message, statusCode);
