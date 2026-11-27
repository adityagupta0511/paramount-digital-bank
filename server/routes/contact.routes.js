
const router = require("express").Router();
const controller = require("../controllers/contact.controller");
const validate = require("../middlewares/validate.middleware");
const { contactLimiter } = require("../middlewares/rateLimit.middleware");
const validator = require("../validators/contact.validator");

router.post(
  "/",
  contactLimiter,
  validator.createEnquiryRules,
  validate,
  controller.createEnquiry,
);

module.exports = router;
