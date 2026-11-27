const { make } = require('../utils/controllerFactory');
const s = require('../services/currency.service');

module.exports = {
  create: make(s.createCurrency, 'Currency created', 201),
  list: make(s.listCurrencies, 'Currencies loaded'),
  get: make(s.getCurrency, 'Currency loaded'),
  update: make(s.updateCurrency, 'Currency updated'),
  setStatus: make(s.setCurrencyStatus, 'Currency status updated'),
  setDefault: make(s.setDefaultCurrency, 'Default currency updated'),
};
