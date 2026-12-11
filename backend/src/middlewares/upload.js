import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { env } from '../config/env.js';
import { badRequest } from '../utils/response.js';

export const UPLOAD_ROOT = path.resolve(env.uploadDir);
fs.mkdirSync(UPLOAD_ROOT, { recursive: true });

// Type groups mirror the limits already used by the frontend forms.
export const FILE_TYPES = {
  image: ['image/jpeg', 'image/png'],
  document: ['application/pdf', 'image/jpeg', 'image/png'],
  media: ['application/pdf', 'image/jpeg', 'image/png', 'video/mp4'],
};
const BLOCKED_EXT = /\.(exe|bat|cmd|sh|js|mjs|php|py|jar|msi|com|scr|html?)$/i;

/**
 * uploader({ folder: 'kyc', types: 'document', maxMB: 10 }).array('files', 5)
 * - random file names, stored under UPLOAD_DIR/<folder>/ (never a public static path)
 * - save relPath(file) in MySQL
 */
export function uploader({ folder = 'misc', types = 'document', maxMB = 10 } = {}) {
  const allowed = FILE_TYPES[types] || types;
  const dest = path.join(UPLOAD_ROOT, folder);
  fs.mkdirSync(dest, { recursive: true });

  return multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, dest),
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase().slice(0, 8);
        cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`);
      },
    }),
    limits: { fileSize: maxMB * 1024 * 1024, files: 20 },
    fileFilter: (_req, file, cb) => {
      if (BLOCKED_EXT.test(file.originalname) || !allowed.includes(file.mimetype)) {
        return cb(badRequest(`Unsupported file "${file.originalname}". Allowed: ${allowed.join(', ')}`));
      }
      cb(null, true);
    },
  });
}

/** Path to store in MySQL (relative to UPLOAD_ROOT). */
export const relPath = (file) => path.relative(UPLOAD_ROOT, file.path).split(path.sep).join('/');
