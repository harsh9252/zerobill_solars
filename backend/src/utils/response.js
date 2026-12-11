// Standard envelope for every API response: { success, data, message, errors }
export const ok = (res, data = null, message = 'OK', status = 200) =>
  res.status(status).json({ success: true, data, message, errors: null });

export const created = (res, data = null, message = 'Created') => ok(res, data, message, 201);

export const fail = (res, message = 'Request failed', status = 400, errors = null) =>
  res.status(status).json({ success: false, data: null, message, errors });

export class HttpError extends Error {
  constructor(status, message, errors = null) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}
export const badRequest = (msg, errors) => new HttpError(400, msg, errors);
export const unauthorized = (msg = 'Unauthorized') => new HttpError(401, msg);
export const forbidden = (msg = 'Forbidden') => new HttpError(403, msg);
export const notFound = (msg = 'Not found') => new HttpError(404, msg);
export const conflict = (msg = 'Conflict') => new HttpError(409, msg);

/** Wrap async route handlers so thrown errors reach errorHandler. */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
