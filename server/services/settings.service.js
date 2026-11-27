const BankSettings = require('../models/BankSettings');
const pick = require('../utils/pick');
const audit = require('./audit.helpers');
const { SETTINGS_FIELDS, BRANDING_FIELDS } = require('../validators/settings.validator');

// { security: { lockMinutes: 5 } } -> { 'security.lockMinutes': 5 }  (so sibling fields are not wiped)
function flatten(obj, prefix = '') {
  return Object.entries(obj).reduce((acc, [k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === 'object' && !Array.isArray(v) ? { ...acc, ...flatten(v, key) } : { ...acc, [key]: v };
  }, {});
}

const getSettings = () => BankSettings.getSettings();

async function getAdminSettings() {
  const s = await getSettings();
  const { branding, ...rest } = s.toJSON();
  return rest;
}

async function updateSettings(actor, data, req) {
  const changes = flatten(pick(data, SETTINGS_FIELDS));
  await getSettings(); // make sure the document exists
  const updated = await BankSettings.findOneAndUpdate({ key: 'main' }, { $set: changes }, { new: true, runValidators: true });
  await audit(actor, req, 'settings.update', 'BankSettings', updated._id, { changes });
  const { branding, ...rest } = updated.toJSON();
  return rest;
}

// Public: safe to show on the website (no auth).
async function getBranding() {
  return (await getSettings()).branding;
}

async function updateBranding(actor, data, req) {
  const changes = Object.fromEntries(Object.entries(pick(data, BRANDING_FIELDS)).map(([k, v]) => [`branding.${k}`, v]));
  await getSettings();
  const updated = await BankSettings.findOneAndUpdate({ key: 'main' }, { $set: changes }, { new: true, runValidators: true });
  await audit(actor, req, 'branding.update', 'BankSettings', updated._id, { fields: Object.keys(changes) });
  return updated.branding;
}

module.exports = { getSettings, getAdminSettings, updateSettings, getBranding, updateBranding };
