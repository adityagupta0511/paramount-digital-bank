const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { make } = require("../utils/controllerFactory");
const s = require("../services/transfer.service");

const create = asyncHandler(async (req, res) => {
  const r = await s.createTransfer(req.user, req.valid, req);
  if (r.replayed)
    return success(
      res,
      r.transfer,
      "Already processed (duplicate request)",
      200,
      { replayed: true },
    );
  return success(res, r.transfer, "Transfer successful", 201, {
    replayed: false,
  });
});

module.exports = {
  create,
  list: make(s.listTransfers, "Transfers loaded"),
  get: make(s.getTransfer, "Transfer loaded"),
};
