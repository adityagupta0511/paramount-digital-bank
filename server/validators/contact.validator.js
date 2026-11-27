
const { body, query, param } = require("express-validator");

// Public website and customer portal enquiry submission
exports.createEnquiryRules = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be between 2 and 100 characters")
    .matches(/^[\p{L}\p{M} .'-]+$/u)
    .withMessage("Name contains invalid characters"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please enter a valid email address")
    .normalizeEmail()
    .isLength({ max: 254 })
    .withMessage("Email must not exceed 254 characters"),

  body("phone")
    .trim()
    .notEmpty()
    .withMessage("Phone number is required")
    .matches(/^\+?[0-9\s()-]{7,20}$/)
    .withMessage("Please enter a valid phone number"),

  body("subject")
    .trim()
    .notEmpty()
    .withMessage("Subject is required")
    .isLength({ min: 3, max: 120 })
    .withMessage("Subject must be between 3 and 120 characters"),

  body("message")
    .trim()
    .notEmpty()
    .withMessage("Message is required")
    .isLength({ min: 10, max: 2000 })
    .withMessage("Message must be between 10 and 2000 characters"),
];

// Admin and Employee enquiry listing
exports.enquiryListRules = [
  query("status")
    .optional()
    .isIn(["new", "in_progress", "resolved", "closed"])
    .withMessage("Invalid enquiry status"),

  query("search")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("Search query is too long"),
];

// Admin status update
exports.enquiryStatusRules = [
  param("id")
    .isMongoId()
    .withMessage("Invalid enquiry ID"),

  body("status")
    .isIn(["new", "in_progress", "resolved", "closed"])
    .withMessage("Invalid enquiry status"),
];

// Admin assigns enquiry to an employee
exports.assignEnquiryRules = [
  param("id")
    .isMongoId()
    .withMessage("Invalid enquiry ID"),

  body("employeeId")
    .isMongoId()
    .withMessage("Invalid employee ID"),
];

// Common enquiry ID validation
exports.enquiryIdRules = [
  param("id")
    .isMongoId()
    .withMessage("Invalid enquiry ID"),
];
