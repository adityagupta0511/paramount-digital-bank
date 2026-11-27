const { make } = require("../utils/controllerFactory");
const s = require("../services/beneficiary.service");

module.exports = {
  verify: make(s.verifyAccount, "Account verified"),
  add: make(s.addBeneficiary, "Beneficiary added", 201),
  list: make(s.listBeneficiaries, "Beneficiaries loaded"),
  get: make(s.getBeneficiary, "Beneficiary loaded"),
  update: make(s.updateBeneficiary, "Beneficiary updated"),
  remove: make(s.removeBeneficiary, "Beneficiary removed"),
};
