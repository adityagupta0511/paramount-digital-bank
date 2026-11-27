const { make } = require('../utils/controllerFactory');
const s = require('../services/notification.service');

module.exports = {
  list: make(s.listMine, 'Notifications loaded'),
  markRead: make(s.markRead, 'Marked as read'),
  markAllRead: make(s.markAllRead, 'All marked as read'),
};
