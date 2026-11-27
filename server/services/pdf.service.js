const PDFDocument = require('pdfkit');

const NAVY = '#102A43';
const TEAL = '#0D9488';
const GRAY = '#64748B';

// Runs build(doc) and returns the finished PDF as a Buffer.
function render(title, build) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40, compress: process.env.NODE_ENV !== 'test', info: { Title: title, Producer: 'Paramount Bank' } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    try { build(doc); doc.end(); } catch (err) { reject(err); }
  });
}

function header(doc, bankName, title, subtitle) {
  doc.rect(0, 0, doc.page.width, 64).fill(NAVY);
  doc.fillColor('#FFFFFF').fontSize(20).font('Helvetica-Bold').text(bankName, 40, 22);
  doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(15).text(title, 40, 84);
  if (subtitle) doc.fillColor(GRAY).font('Helvetica').fontSize(9).text(subtitle, 40, doc.y + 2);
  doc.moveDown(0.8);
}

function footer(doc, text) {
  doc.fillColor(GRAY).font('Helvetica').fontSize(8).text(text, 40, doc.page.height - 50, { width: doc.page.width - 80, align: 'center' });
}

// key/value block
function facts(doc, pairs) {
  const startY = doc.y + 6;
  let y = startY;
  doc.fontSize(10);
  for (const [label, value] of pairs) {
    doc.fillColor(GRAY).font('Helvetica').text(label, 40, y, { width: 150 });
    doc.fillColor(NAVY).font('Helvetica-Bold').text(String(value ?? '-'), 200, y, { width: 340 });
    y += 20;
  }
  doc.y = y;
}

// A table that adds pages as needed. columns: [{key,label,weight?,align?}]
function table(doc, columns, rows, { fontSize = 8 } = {}) {
  const usable = doc.page.width - 80;
  const totalWeight = columns.reduce((t, c) => t + (c.weight || 1), 0);
  const widths = columns.map((c) => ((c.weight || 1) / totalWeight) * usable);
  const rowH = fontSize + 8;

  const drawHeader = (y) => {
    doc.rect(40, y, usable, rowH + 2).fill(NAVY);
    let x = 40;
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(fontSize);
    columns.forEach((c, i) => { doc.text(c.label, x + 3, y + 5, { width: widths[i] - 6, height: rowH, ellipsis: true, lineBreak: false, align: c.align || 'left' }); x += widths[i]; });
    return y + rowH + 2;
  };

  let y = drawHeader(doc.y + 4);
  rows.forEach((row, idx) => {
    if (y + rowH > doc.page.height - 60) { doc.addPage(); y = drawHeader(40); }
    if (idx % 2 === 0) doc.rect(40, y, usable, rowH).fill('#F1F5F9');
    let x = 40;
    doc.fillColor(NAVY).font('Helvetica').fontSize(fontSize);
    columns.forEach((c, i) => { doc.text(String(row[c.key] ?? ''), x + 3, y + 4, { width: widths[i] - 6, height: rowH, ellipsis: true, lineBreak: false, align: c.align || 'left' }); x += widths[i]; });
    y += rowH;
  });
  doc.y = y + 6;
}

// ---------- documents ----------
exports.receiptPdf = (r) =>
  render(`Receipt ${r.reference}`, (doc) => {
    header(doc, r.bankName, r.title, `Receipt number: ${r.reference}`);
    facts(doc, r.lines);
    doc.moveDown(1);
    doc.roundedRect(40, doc.y, doc.page.width - 80, 54, 6).fill('#ECFDF5');
    doc.fillColor(TEAL).font('Helvetica-Bold').fontSize(20).text(r.amountFormatted, 40, doc.y - 40, { width: doc.page.width - 80, align: 'center' });
    doc.y += 50;
    footer(doc, 'This is a computer generated receipt. It does not show your balance.');
  });

exports.statementPdf = (s) =>
  render(`Statement ${s.account.accountNumber}`, (doc) => {
    header(doc, s.bankName, 'Account Statement', `Period: ${s.period.from.slice(0, 10)} to ${s.period.to.slice(0, 10)}`);
    facts(doc, [
      ['Account holder', s.account.holder], ['Account number', s.account.accountNumber], ['Account type', s.account.type],
      ['Branch', s.account.branch], ['Currency', s.account.currency],
      ['Opening balance', s.openingBalanceFormatted], ['Total credits', s.totalCreditsFormatted],
      ['Total debits', s.totalDebitsFormatted], ['Closing balance', s.closingBalanceFormatted],
    ]);
    if (s.truncated) doc.fillColor('#B45309').fontSize(9).text('Only the first rows are shown. Choose a shorter period.');
    table(doc, [
      { key: 'date', label: 'Date', weight: 1.5 }, { key: 'reference', label: 'Reference', weight: 2.4 }, { key: 'description', label: 'Description', weight: 2.6 },
      { key: 'debit', label: 'Debit', weight: 1.2, align: 'right' }, { key: 'credit', label: 'Credit', weight: 1.2, align: 'right' }, { key: 'balance', label: 'Balance', weight: 1.3, align: 'right' },
    ], s.rows);
    footer(doc, 'This is a computer generated statement.');
  });

exports.reportPdf = (r) =>
  render(r.title, (doc) => {
    header(doc, r.bankName, r.title, `Generated: ${r.generatedAt.slice(0, 19).replace('T', ' ')} UTC${r.filterText ? `  |  ${r.filterText}` : ''}`);
    if (r.summaryLines?.length) { facts(doc, r.summaryLines); doc.moveDown(0.5); }
    if (r.truncated) doc.fillColor('#B45309').fontSize(9).text(`Only the first ${r.rows.length} rows are shown. Narrow the filters to see the rest.`);
    table(doc, r.columns, r.rows, { fontSize: r.columns.length > 8 ? 6.5 : 8 });
    footer(doc, 'Confidential - for authorised bank staff only.');
  });
