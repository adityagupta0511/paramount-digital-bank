const ApiError = require('./ApiError');

// "100.50" -> 10050. Pure string math, no floating point.
function toMinor(input, decimals = 2) {
  const s = String(input).trim();
  const re = decimals === 0 ? /^\d{1,12}$/ : new RegExp(`^\\d{1,12}(\\.\\d{1,${decimals}})?$`);
  if (!re.test(s)) {
    throw new ApiError(422, decimals === 0 ? 'Amount must be a whole number' : `Amount can have at most ${decimals} decimal places`, 'INVALID_AMOUNT');
  }
  const [whole, frac = ''] = s.split('.');
  const minor = Number(whole + frac.padEnd(decimals, '0'));
  if (!Number.isSafeInteger(minor)) throw new ApiError(422, 'Amount is too large', 'INVALID_AMOUNT');
  return minor;
}

// 10050 -> "100.50"
function fromMinor(minor, decimals = 2) {
  const negative = minor < 0;
  const s = String(Math.abs(minor)).padStart(decimals + 1, '0');
  const whole = s.slice(0, s.length - decimals);
  const frac = decimals ? `.${s.slice(-decimals)}` : '';
  return `${negative ? '-' : ''}${whole}${frac}`;
}

const formatMinor = (minor, currency) => `${currency?.symbol || ''}${fromMinor(minor, currency?.decimals ?? 2)}`;

module.exports = { toMinor, fromMinor, formatMinor };
