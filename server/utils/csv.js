// Builds a CSV text. Protects against "CSV injection": a cell that starts with = + - @ could run
// as a formula when opened in Excel, so we put an apostrophe in front of it (numbers are left alone).
const isNumber = /^-?\d+(\.\d+)?$/;

function cell(value) {
  let s = value === null || value === undefined ? '' : value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(s) && !isNumber.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

exports.toCsv = (columns, rows) => {
  const head = columns.map((c) => cell(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => cell(r[c.key])).join(','));
  return `\uFEFF${[head, ...body].join('\r\n')}\r\n`; // BOM so Excel reads UTF-8 correctly
};
