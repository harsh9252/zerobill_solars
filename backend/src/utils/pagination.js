// Pagination helper
import { ok } from './response.js';

/**
 * Parse pagination parameters from query string
 * @param {object} query - req.query
 * @returns {{ page, limit, offset }}
 */
export function parsePagination(query) {
  let page = parseInt(query.page) || 1;
  let limit = parseInt(query.limit) || 10;

  // Validate
  if (page < 1) page = 1;
  if (limit < 1) limit = 10;
  if (limit > 100) limit = 100; // Max 100 per page

  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

/**
 * Send paginated response
 * @param {Response} res - Express response object
 * @param {object} options
 *   - items: array of items
 *   - page: current page
 *   - limit: items per page
 *   - total: total count
 *   - message: response message (optional)
 *   - status: HTTP status (default 200)
 */
export function paged(res, options) {
  const { items, page, limit, total, message = 'OK', status = 200 } = options;

  const totalPages = Math.ceil(total / limit);

  return ok(res, {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasMore: page < totalPages,
    },
  }, message, status);
}
