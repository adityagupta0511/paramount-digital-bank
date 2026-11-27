const { make } = require('../utils/controllerFactory');
const s = require('../services/settings.service');
const { listAuditLogs } = require('../services/audit.service');

module.exports = {
  get: make(s.getAdminSettings, 'Settings loaded'),
  update: make(s.updateSettings, 'Settings updated'),
  getBranding: make(s.getBranding, 'Branding loaded'),
  updateBranding: make(s.updateBranding, 'Branding updated'),
  auditLogs: make(listAuditLogs, 'Audit logs loaded'),
};
