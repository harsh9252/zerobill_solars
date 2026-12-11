import { ZodError } from 'zod';
import multer from 'multer';
import { env } from '../config/env.js';
import { fail, HttpError } from '../utils/response.js';

export function notFoundHandler(req, res) {
  return fail(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) return fail(res, err.message, err.status, err.errors);

  if (err instanceof ZodError) {
    const errors = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    return fail(res, 'Validation failed', 422, errors);
  }

  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large' : err.message;
    return fail(res, msg, 400);
  }

  if (err?.code === 'ER_DUP_ENTRY') return fail(res, 'Duplicate entry', 409);

  console.error('[error]', err);
  return fail(res, env.isProd ? 'Internal server error' : err.message || 'Internal server error', 500);
}
