const ContactEnquiry = require("../models/ContactEnquiry");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const { paginate, searchRegex } = require("../utils/pagination");
const { ROLES } = require("../constants/roles");
const audit = require("./audit.helpers");

// ==========================================
// CREATE ENQUIRY
// Public visitor and logged-in customer
// ==========================================

async function createEnquiry(actor, data, req) {
  const isCustomer = actor?.role === ROLES.CUSTOMER;

  const enquiry = await ContactEnquiry.create({
    name: data.name,
    email: data.email,
    phone: data.phone,
    subject: data.subject,
    message: data.message,
    customer: isCustomer ? actor._id : null,
    createdBy: isCustomer ? actor._id : null,
    source: isCustomer ? "customer_portal" : "website",
  });

  await audit(
    actor,
    req,
    "contact_enquiry.created",
    "ContactEnquiry",
    enquiry._id,
    { source: enquiry.source },
  );

  return {
    id: enquiry._id,
    status: enquiry.status,
    createdAt: enquiry.createdAt,
  };
}

// ==========================================
// LIST ENQUIRIES
// Admin: all enquiries
// Employee: assigned enquiries only
// Customer: own enquiries only
// ==========================================

async function listEnquiries(actor, query) {
  const filter = {};

  if (actor.role === ROLES.EMPLOYEE) {
    filter.assignedEmployee = actor._id;
  } else if (actor.role === ROLES.CUSTOMER) {
    filter.customer = actor._id;
  } else if (actor.role !== ROLES.ADMIN) {
    throw ApiError.forbidden();
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.search) {
    const regex = searchRegex(query.search);

    if (regex) {
      filter.$or = [
        { name: regex },
        { email: regex },
        { phone: regex },
        { subject: regex },
      ];
    }
  }

  return paginate(ContactEnquiry, filter, query, {
    sortable: ["createdAt", "name", "status"],
    defaultSort: "createdAt",
    populate: [
      { path: "customer", select: "fullName email" },
      { path: "assignedEmployee", select: "fullName email" },
      { path: "assignedBy", select: "fullName email" },
    ],
  });
}

// ==========================================
// GET SINGLE ENQUIRY
// ==========================================

async function getEnquiry(actor, { id }) {
  const enquiry = await ContactEnquiry.findById(id)
    .populate("customer", "fullName email")
    .populate("assignedEmployee", "fullName email")
    .populate("assignedBy", "fullName email");

  if (!enquiry) {
    throw ApiError.notFound("Contact enquiry not found");
  }

  // Customer can access only their own enquiry.
  if (
    actor.role === ROLES.CUSTOMER &&
    String(enquiry.customer?._id || enquiry.customer) !== String(actor._id)
  ) {
    throw ApiError.notFound("Contact enquiry not found");
  }

  // Employee can access only assigned enquiries.
  if (
    actor.role === ROLES.EMPLOYEE &&
    String(enquiry.assignedEmployee?._id || enquiry.assignedEmployee) !==
      String(actor._id)
  ) {
    throw ApiError.notFound("Contact enquiry not found");
  }

  if (![ROLES.ADMIN, ROLES.EMPLOYEE, ROLES.CUSTOMER].includes(actor.role)) {
    throw ApiError.forbidden();
  }

  return enquiry;
}

// ==========================================
// ASSIGN ENQUIRY
// Admin only
// ==========================================

async function assignEnquiry(actor, { id, employeeId }, req) {
  const enquiry = await ContactEnquiry.findById(id);

  if (!enquiry) {
    throw ApiError.notFound("Contact enquiry not found");
  }

  const employee = await User.findOne({
    _id: employeeId,
    role: ROLES.EMPLOYEE,
    status: "active",
  });

  if (!employee) {
    throw ApiError.badRequest(
      "Selected employee does not exist or is inactive",
    );
  }

  const previousEmployee = enquiry.assignedEmployee;

  enquiry.assignedEmployee = employee._id;
  enquiry.assignedBy = actor._id;

  await enquiry.save();

  await audit(
    actor,
    req,
    "contact_enquiry.assigned",
    "ContactEnquiry",
    enquiry._id,
    {
      previousEmployee,
      assignedEmployee: employee._id,
    },
  );

  return enquiry;
}

// ==========================================
// UPDATE ENQUIRY STATUS
// Admin: any enquiry
// Employee: assigned enquiries only
// ==========================================

async function updateEnquiryStatus(actor, { id, status }, req) {
  const enquiry = await ContactEnquiry.findById(id);

  if (!enquiry) {
    throw ApiError.notFound("Contact enquiry not found");
  }

  if (actor.role === ROLES.EMPLOYEE) {
    if (String(enquiry.assignedEmployee) !== String(actor._id)) {
      throw ApiError.notFound("Contact enquiry not found");
    }
  } else if (actor.role !== ROLES.ADMIN) {
    throw ApiError.forbidden();
  }

  const previousStatus = enquiry.status;

  enquiry.status = status;
  enquiry.resolvedAt = status === "resolved" ? new Date() : null;

  await enquiry.save();

  await audit(
    actor,
    req,
    "contact_enquiry.status_updated",
    "ContactEnquiry",
    enquiry._id,
    {
      previousStatus,
      newStatus: status,
    },
  );

  return enquiry;
}

module.exports = {
  createEnquiry,
  listEnquiries,
  getEnquiry,
  assignEnquiry,
  updateEnquiryStatus,
};
