const path = require('path');

// We trust the CONTENT of the file, never its name or the type the browser claims.
const TYPES = [
  { mime: 'application/pdf', ext: 'pdf', match: (b) => b.length > 5 && b.subarray(0, 5).toString('latin1') === '%PDF-' },
  { mime: 'image/png', ext: 'png', match: (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) },
  { mime: 'image/jpeg', ext: 'jpg', match: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
];

const detectType = (buffer) => TYPES.find((t) => t.match(buffer)) || null;

// "../../etc/passwd.png" -> "passwd.png". Only safe characters survive.
function cleanFilename(name = 'file') {
  const base = path.basename(String(name).replace(/\\/g, '/'));
  const cleaned = base.replace(/[^A-Za-z0-9._ -]/g, '_').replace(/\.{2,}/g, '.').replace(/^\.+/, '').trim().slice(0, 80);
  return cleaned || 'file';
}

const extOf = (name) => path.extname(String(name)).replace('.', '').toLowerCase();

module.exports = { TYPES, detectType, cleanFilename, extOf };
