const { validationResult, matchedData } = require("express-validator");
const ApiError = require("../utils/ApiError");

// After validation, req.valid holds ONLY the fields that have a validation rule
// (body + query + params). Controllers use req.valid, never req.body.
// Any extra field an attacker adds (role, balance, permissions...) is dropped here.
module.exports = (req, _res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const details = result
      .array()
      .map((e) => ({ field: e.path, message: e.msg }));
    return next(
      new ApiError(422, details[0].message, "VALIDATION_ERROR", details),
    );
  }
  req.valid = matchedData(req, {
    includeOptionals: false,
    onlyValidData: true,
  });
  next();
};
