const Beneficiary = require("../models/Beneficiary");
const BankAccount = require("../models/BankAccount");
const ApiError = require("../utils/ApiError");
const audit = require("./audit.helpers");
const settingsService = require("./settings.service");
const { verifyPassword } = require("./reauth.service");
const { notify } = require("./notification.service");
const { paginate, str } = require("../utils/pagination");
const { ACCOUNT_STATUS } = require("../constants/statuses");

// "John Smith" -> "John S."  (the sender sees enough to confirm the person, never the full name)
const maskName = (name = "") => {
  const [first, ...rest] = name.trim().split(/\s+/);
  return rest.length
    ? `${first} ${rest[rest.length - 1][0].toUpperCase()}.`
    : first;
};
const maskAccount = (n = "") =>
  `${"*".repeat(Math.max(0, n.length - 4))}${n.slice(-4)}`;

// Same answer for "does not exist" and "not active", so nobody can probe which numbers exist.
async function findPayableAccount(accountNumber) {
  const account = await BankAccount.findOne({
    accountNumber,
    status: ACCOUNT_STATUS.ACTIVE,
  })
    .populate("customer", "fullName status")
    .populate("currency", "code");
  if (!account || account.customer.status !== "active")
    throw ApiError.notFound(
      "No active account found with this number",
      "ACCOUNT_NOT_FOUND",
    );
  return account;
}

const present = (b) => {
  const o = b.toJSON();
  o.accountNumberMasked = maskAccount(b.accountNumber);
  o.canTransfer = b.status === "active" && b.activeFrom <= new Date();
  return o;
};

// Step 1 for the customer: check the account number and see WHO owns it before saving it.
async function verifyAccount(actor, { accountNumber }) {
  const account = await findPayableAccount(accountNumber);
  if (String(account.customer._id) === String(actor._id)) {
    throw new ApiError(
      422,
      "This is your own account. Use a transfer between your own accounts.",
      "OWN_ACCOUNT",
    );
  }
  return {
    accountNumber: maskAccount(accountNumber),
    accountHolderName: maskName(account.customer.fullName),
    currency: account.currency.code,
  };
}

async function addBeneficiary(
  actor,
  { accountNumber, nickname, password },
  req,
) {
  await verifyPassword(actor._id, password);
  const account = await findPayableAccount(accountNumber);
  if (String(account.customer._id) === String(actor._id))
    throw new ApiError(
      422,
      "This is your own account. Use a transfer between your own accounts.",
      "OWN_ACCOUNT",
    );

  const { security } = await settingsService.getSettings();
  const activeFrom = new Date(
    Date.now() + security.beneficiaryCoolingMinutes * 60 * 1000,
  );

  let b = await Beneficiary.findOne({ owner: actor._id, accountNumber });
  if (b && b.status === "active")
    throw ApiError.conflict(
      "This beneficiary is already saved",
      "DUPLICATE_BENEFICIARY",
    );
  try {
    if (b) {
      b.set({
        status: "active",
        activeFrom,
        nickname,
        accountHolderName: maskName(account.customer.fullName),
        account: account._id,
      });
      await b.save();
    } else {
      b = await Beneficiary.create({
        owner: actor._id,
        account: account._id,
        accountNumber,
        accountHolderName: maskName(account.customer.fullName),
        nickname,
        activeFrom,
      });
    }
  } catch (err) {
    if (err.code === 11000)
      throw ApiError.conflict(
        "This beneficiary is already saved",
        "DUPLICATE_BENEFICIARY",
      );
    throw err;
  }

  await audit(actor, req, "beneficiary.add", "Beneficiary", b._id);
  await notify(actor._id, {
    title: "New beneficiary added",
    message: `You added ${b.accountHolderName} as a beneficiary.`,
    type: "security",
    emailText:
      "A new beneficiary was added to your account. If this was not you, contact the bank immediately.",
  });
  return present(b);
}

async function listBeneficiaries(actor, q) {
  const filter = { owner: actor._id };
  filter.status = str(q.status) || "active";
  const result = await paginate(Beneficiary, filter, q, {
    sortable: ["createdAt", "nickname", "accountHolderName"],
  });
  return { items: result.items.map(present), meta: result.meta };
}

async function mine(actor, id) {
  const b = await Beneficiary.findOne({ _id: id, owner: actor._id }); // someone else's beneficiary = 404
  if (!b) throw ApiError.notFound("Beneficiary not found");
  return b;
}

async function getBeneficiary(actor, { id }) {
  return present(await mine(actor, id));
}

// Only the nickname can change. The account itself can never be edited (remove it and add a new one).
async function updateBeneficiary(actor, { id, nickname }, req) {
  const b = await mine(actor, id);
  b.nickname = nickname;
  await b.save();
  await audit(actor, req, "beneficiary.update", "Beneficiary", id);
  return present(b);
}

// Soft delete: old transfers keep pointing to it.
async function removeBeneficiary(actor, { id }, req) {
  const b = await mine(actor, id);
  b.status = "inactive";
  await b.save();
  await audit(actor, req, "beneficiary.remove", "Beneficiary", id);
  return present(b);
}

module.exports = {
  maskName,
  maskAccount,
  verifyAccount,
  addBeneficiary,
  listBeneficiaries,
  getBeneficiary,
  updateBeneficiary,
  removeBeneficiary,
};
