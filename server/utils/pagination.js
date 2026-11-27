const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Query values can be arrays/objects if an attacker sends ?status=a&status=b. Accept strings only.
const str = (v) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const searchRegex = (v) =>
  str(v) ? new RegExp(escapeRegex(str(v)), "i") : undefined;

function parsePagination(
  q = {},
  { sortable = [], defaultSort = "createdAt" } = {},
) {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(q.limit, 10) || 20));
  const sortBy = sortable.includes(q.sortBy) ? q.sortBy : defaultSort;
  const order = q.order === "asc" ? 1 : -1;
  return {
    page,
    limit,
    skip: (page - 1) * limit,
    sort: { [sortBy]: order, _id: -1 },
  };
}

// Runs find + count and returns { items, meta }.
async function paginate(
  Model,
  filter,
  q,
  { sortable, defaultSort, populate = [], select } = {},
) {
  const { page, limit, skip, sort } = parsePagination(q, {
    sortable,
    defaultSort,
  });
  let query = Model.find(filter).sort(sort).skip(skip).limit(limit);
  if (select) query = query.select(select);
  for (const p of populate) query = query.populate(p);
  const [items, total] = await Promise.all([
    query,
    Model.countDocuments(filter),
  ]);
  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

// Date range filter: from/to are ISO date strings that already passed validation.
function dateRange(q, field = "createdAt") {
  const range = {};
  if (q.from) range.$gte = new Date(q.from);
  if (q.to) {
    const to = new Date(q.to);
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(q.to)))
      to.setUTCHours(23, 59, 59, 999); // whole day when only a date is given
    range.$lte = to;
  }
  return Object.keys(range).length ? { [field]: range } : {};
}

module.exports = {
  escapeRegex,
  str,
  searchRegex,
  parsePagination,
  paginate,
  dateRange,
};
