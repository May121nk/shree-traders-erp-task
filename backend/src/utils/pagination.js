function parsePagination(query = {}, defaults = { page: 1, limit: 10, maxLimit: 100 }) {
  const rawPage = parseInt(query.page, 10);
  const rawLimit = parseInt(query.limit, 10);

  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : defaults.page;
  let limit = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : defaults.limit;
  if (limit > defaults.maxLimit) {
    limit = defaults.maxLimit;
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

function buildPaginationMeta({ page, limit, total }) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  parsePagination,
  buildPaginationMeta,
  escapeRegex,
};
