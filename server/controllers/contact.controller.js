const { make } = require("../utils/controllerFactory");
const service = require("../services/contact.service");

module.exports = {
  createEnquiry: make(
    service.createEnquiry,
    "Your enquiry has been submitted successfully",
    201,
  ),
  listEnquiries: make(service.listEnquiries, "Contact enquiries loaded"),
  getEnquiry: make(service.getEnquiry, "Contact enquiry loaded"),
  assignEnquiry: make(service.assignEnquiry, "Contact enquiry assigned"),
  updateEnquiryStatus: make(service.updateEnquiryStatus, "Contact enquiry status updated"),
};
