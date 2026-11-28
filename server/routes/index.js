const router = require("express").Router();

router.get("/health", (_req, res) =>
  res.json({
    success: true,
    message: "Paramount Digital Banking Demo API is running",
  }),
);

router.use("/auth", require("./auth.routes"));
router.use("/admin", require("./admin.routes"));
router.use("/employees", require("./employee.routes"));
router.use("/customers", require("./customer.routes"));
router.use("/accounts", require("./account.routes"));
router.use("/transactions", require("./transaction.routes"));
router.use("/deposits", require("./deposit.routes"));
router.use("/withdrawals", require("./withdrawal.routes"));
router.use("/branches", require("./branch.routes"));
router.use("/currencies", require("./currency.routes"));
router.use("/branding", require("./branding.routes"));
router.use("/notifications", require("./notification.routes"));
router.use("/approvals", require("./approval.routes"));
router.use("/transfers", require("./transfer.routes"));
router.use("/beneficiaries", require("./beneficiary.routes"));
router.use("/receipts", require("./receipt.routes"));
router.use("/statements", require("./statement.routes"));
router.use("/reports", require("./report.routes"));
router.use("/uploads", require("./upload.routes"));
router.use("/contact", require("./contact.routes"));
router.use("/account-applications", require("./accountApplication.routes"));

module.exports = router;
