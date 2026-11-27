const { make } = require('../utils/controllerFactory');
const service = require('../services/accountApplication.service');

module.exports = {
  submit: make(service.submitApplication, 'Your account application has been received', 201),
  list: make(service.listApplications, 'Account applications loaded'),
  get: make(service.getApplication, 'Account application loaded'),
  update: make(service.updateApplication, 'Account application updated'),
};
