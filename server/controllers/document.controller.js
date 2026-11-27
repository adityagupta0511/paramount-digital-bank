const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const receipts = require('../services/receipt.service');

// Files with money data must never be cached or sniffed by the browser.
const sendFile = (res, buffer, contentType, filename) => {
  res.set({
    'Content-Type': contentType,
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Content-Length': buffer.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(buffer);
};

const receipt = (loader) => asyncHandler(async (req, res) => {
  const r = await loader(req.user, req.valid);
  if (req.valid.format === 'json') return success(res, { ...r.data, bankName: r.bankName, title: r.title, lines: r.lines }, 'Receipt loaded');
  return sendFile(res, await receipts.receiptPdf(r), 'application/pdf', `receipt-${r.reference}.pdf`);
});

exports.transactionReceipt = receipt(receipts.transactionReceipt);
exports.transferReceipt = receipt(receipts.transferReceipt);

exports.statement = asyncHandler(async (req, res) => {
  const s = await receipts.accountStatement(req.user, req.valid);
  const name = `statement-${s.account.accountNumber}-${s.period.from.slice(0, 10)}_${s.period.to.slice(0, 10)}`;
  if (req.valid.format === 'json') return success(res, s, 'Statement loaded');
  if (req.valid.format === 'csv') return sendFile(res, Buffer.from(receipts.statementCsv(s), 'utf8'), 'text/csv; charset=utf-8', `${name}.csv`);
  return sendFile(res, await receipts.statementPdf(s), 'application/pdf', `${name}.pdf`);
});
exports.sendFile = sendFile;
