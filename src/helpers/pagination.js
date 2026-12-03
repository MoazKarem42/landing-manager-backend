const { DEFAULT_PAGINATION } = require("../utils/constants");

function getPagination(query) {
  const page = Math.max(parseInt(query.page, 10) || DEFAULT_PAGINATION.page, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || DEFAULT_PAGINATION.limit, 1), 100);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function buildMeta({ page, limit, total }) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

module.exports = { getPagination, buildMeta };