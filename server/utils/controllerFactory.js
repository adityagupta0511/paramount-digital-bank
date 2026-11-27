const asyncHandler = require("./asyncHandler");
const { send } = require("./apiResponse");

// make(service.fn, 'Message', 201) -> controller that calls service.fn(actor, validData, req)
// Controllers stay thin. All business logic lives in services.
exports.make = (fn, message = "OK", status = 200) =>
  asyncHandler(async (req, res) =>
    send(res, await fn(req.user, req.valid || {}, req), message, status),
  );
