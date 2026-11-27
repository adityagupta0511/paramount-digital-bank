// Returns a new object with only the allowed keys that are present.
module.exports = (obj = {}, keys = []) =>
  keys.reduce((out, k) => (obj[k] !== undefined ? { ...out, [k]: obj[k] } : out), {});
