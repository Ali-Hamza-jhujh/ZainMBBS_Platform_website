// Query optimization utilities

// Pagination helper
exports.paginate = (query, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  return query.skip(skip).limit(limit);
};

// Select only necessary fields
exports.selectFields = (fields) => {
  return fields.join(' ');
};

// Build filter query
exports.buildFilterQuery = (filters) => {
  const query = {};
  
  Object.keys(filters).forEach(key => {
    if (filters[key] !== undefined && filters[key] !== null && filters[key] !== '') {
      query[key] = filters[key];
    }
  });
  
  return query;
};

// Aggregate with pagination
exports.aggregateWithPagination = async (model, pipeline, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  
  const results = await model.aggregate([
    ...pipeline,
    {
      $facet: {
        metadata: [{ $count: 'total' }],
        data: [{ $skip: skip }, { $limit: limit }]
      }
    }
  ]);
  
  const total = results[0].metadata[0]?.total || 0;
  const data = results[0].data;
  
  return {
    data,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    }
  };
};