const crypto = require('crypto');

const digits = (n) => Array.from({ length: n }, () => crypto.randomInt(0, 10)).join('');

exports.generateAccountNumber = () => `${crypto.randomInt(1, 10)}${digits(11)}`; // 12 digits, never starts with 0
exports.generateEmployeeCode = () => `EMP${digits(6)}`;
exports.generateCustomerNumber = () => `CUS${digits(8)}`;
exports.generateTransactionReference = () => {
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `TXN${d}${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
};
exports.generateTransferReference = () => {
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `TRF${d}${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
};
exports.generateTransferGroupId = () => crypto.randomUUID();

// Creates a document with a generated unique code. Retries if the code already exists.
exports.createWithCode = async (Model, doc, field, generator, tries = 5) => {
  for (let i = 0; i < tries; i += 1) {
    try {
      return await Model.create({ ...doc, [field]: generator() });
    } catch (err) {
      if (err.code === 11000 && err.keyPattern && err.keyPattern[field]) continue;
      throw err;
    }
  }
  throw new Error(`Could not generate a unique ${field}`);
};
