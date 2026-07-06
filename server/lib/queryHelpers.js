const buildTextSearch = (fields, search) => ({
  OR: fields.map((field) => ({
    [field]: { contains: search, mode: 'insensitive' }
  }))
});

const buildWhereFromFilter = (filter = {}) => {
  const where = {};

  Object.entries(filter).forEach(([key, value]) => {
    if (value === undefined) {
      return;
    }

    if (key === '_id') {
      where.id = value;
      return;
    }

    if (key === '$or') {
      where.OR = value.map((clause) => buildWhereFromFilter(clause));
      return;
    }

    if (key === 'role' && value?.$ne) {
      where.role = { not: value.$ne };
      return;
    }

    if (key === 'role' && value?.$in) {
      where.role = { in: value.$in };
      return;
    }

    if (key === 'email' && typeof value === 'object' && value.$regex) {
      where.email = { contains: value.$regex, mode: 'insensitive' };
      return;
    }

    if (key === 'scheduledDate' && value?.$gte) {
      where.scheduledDate = { ...(where.scheduledDate || {}), gte: value.$gte };
      return;
    }

    if (key === 'resetPasswordExpire' && value?.$gt) {
      where.resetPasswordExpire = { gt: new Date(value.$gt) };
      return;
    }

    if (key === 'userId' && value?.$in) {
      where.userId = { in: value.$in };
      return;
    }

    if (key === 'quizId' && value?.$in) {
      where.quizId = { in: value.$in };
      return;
    }

    if (typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date)) {
      if (value.$regex) {
        where[key] = { contains: value.$regex, mode: value.$options?.includes('i') ? 'insensitive' : undefined };
        return;
      }
    }

    if (key.endsWith('Id') && key !== 'userId' && key !== 'quizId') {
      where[key] = value;
      return;
    }

    where[key] = value;
  });

  return where;
};

const buildOrderBy = (sort = {}) => {
  const entries = Object.entries(sort);
  if (entries.length === 0) {
    return undefined;
  }

  return entries.map(([field, direction]) => ({
    [field]: direction === -1 || direction === 'desc' ? 'desc' : 'asc'
  }));
};

module.exports = {
  buildTextSearch,
  buildWhereFromFilter,
  buildOrderBy
};
