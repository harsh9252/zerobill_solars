// File service: handle file uploads and access control
import fs from 'node:fs';
import path from 'node:path';
import { query, queryOne } from '../config/db.js';
import { UPLOAD_ROOT } from '../middlewares/upload.js';

// File kinds with their allowed ownership/access rules
export const FILE_KINDS = {
  requirement: { table: 'requirements', ownerColumn: 'customer_id' },
  kyc: { table: 'vendors', ownerColumn: 'user_id' },
  project: { table: 'projects', ownerColumn: 'customer_id' },
  chat: { table: 'chat_messages', ownerColumn: 'sender_id' },
  review: { table: 'reviews', ownerColumn: 'customer_id' },
  issue: { table: 'issues', ownerColumn: 'customer_id' },
};

/**
 * Check if user can access a file
 * @param {object} user - { id, roles, ...}
 * @param {string} kind - file kind (requirement, kyc, project, chat, review, issue)
 * @param {BigInt} ownerId - ID of the resource owner
 * @returns {Promise<boolean>}
 */
export async function canAccessFile(user, kind, ownerId, options = {}) {
  if (!user) return false;

  // Admin can access any file
  if (user.roles?.includes('admin') || user.roles?.some(r => r.includes('admin'))) {
    return true;
  }

  // User can access their own files
  if (user.id === ownerId) {
    return true;
  }

  // Requirement files: electricity bills are strictly customer owner + admins only (never vendors)
  if (kind === 'requirement') {
    if (options.fileKind === 'electricity_bill') {
      return false;
    }
    if (options.requirementId) {
      const eligible = await queryOne(
        `SELECT 1 FROM requirement_vendor_eligibility rve
         JOIN vendors v ON rve.vendor_id = v.id
         WHERE rve.requirement_id = ? AND v.user_id = ? AND v.kyc_status = 'approved'
         LIMIT 1`,
        [options.requirementId, user.id]
      );
      if (eligible) return true;
    }
    return false;
  }

  // Bid documents: owning vendor, bids.verify admin, or customer if bid is live and unmasked
  if (kind === 'bid') {
    if (options.customerId === user.id && ['verified', 'shortlisted', 'won'].includes(options.bidStatus)) {
      const unlocked = await queryOne(
        'SELECT 1 FROM bid_unlocks WHERE requirement_id = ? AND customer_id = ? LIMIT 1',
        [options.requirementId, user.id]
      );
      if (unlocked) return true;
      const lowest = await queryOne(
        `SELECT id FROM bids
         WHERE requirement_id = ? AND status IN ('verified', 'shortlisted', 'won')
         ORDER BY total_price ASC, submitted_at ASC, id ASC
         LIMIT 1`,
        [options.requirementId]
      );
      if (lowest?.id === options.bidId) return true;
    }
    return false;
  }

  // For project files, also check assigned vendor
  if (kind === 'project') {
    const vendor = await queryOne(
      'SELECT vendor_id FROM projects WHERE id = ? AND vendor_id = ?',
      [ownerId, user.id]
    );
    if (vendor) return true;
  }

  // Chat messages: check if user is participant
  if (kind === 'chat') {
    const msg = await queryOne(
      `SELECT id FROM chat_messages 
       WHERE id = ? AND (sender_id = ? OR recipient_id = ?)`,
      [ownerId, user.id, user.id]
    );
    if (msg) return true;
  }

  return false;
}

/**
 * Get file path for streaming
 * @param {string} kind
 * @param {string} filename
 * @returns {string} - full file path
 */
export function getFilePath(kind, filename) {
  // Prevent directory traversal
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    throw new Error('Invalid filename');
  }

  const filePath = path.join(UPLOAD_ROOT, kind, filename);

  // Verify path is still under UPLOAD_ROOT
  if (!filePath.startsWith(UPLOAD_ROOT)) {
    throw new Error('Invalid file path');
  }

  return filePath;
}

/**
 * Check if file exists
 * @param {string} filePath
 * @returns {boolean}
 */
export function fileExists(filePath) {
  return fs.existsSync(filePath);
}

/**
 * Get file stats
 * @param {string} filePath
 * @returns {object} - { size, mtime, ... }
 */
export function getFileStats(filePath) {
  return fs.statSync(filePath);
}

/**
 * Save file record (for linking files to entities)
 * @param {object} options
 *   - kind: file kind
 *   - relativePath: path relative to UPLOAD_ROOT
 *   - entityId: ID of the entity this file belongs to
 *   - fileName: original file name
 *   - mimeType: file MIME type
 *   - size: file size in bytes
 * @returns {Promise<{ fileId }>}
 */
export async function saveFileRecord(options) {
  const { kind, relativePath, entityId, fileName, mimeType, size } = options;

  // This assumes a files table exists in the schema
  // For now, return a placeholder
  return {
    fileId: Date.now(),
    kind,
    relativePath,
    entityId,
  };
}
