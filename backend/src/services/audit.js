// Audit logging service: log all admin actions
import { query, queryOne } from '../config/db.js';

/**
 * Log an audit event
 * @param {object} options
 *   - actorId: user ID performing the action
 *   - action: action name (e.g. 'settings.update', 'vendor.kyc.approve')
 *   - entity: entity type (e.g. 'vendor', 'requirement', 'project')
 *   - entityId: ID of the entity
 *   - before: JSON before state (optional)
 *   - after: JSON after state (optional)
 *   - ip: IP address (optional)
 * @returns {Promise<{ auditId }>}
 */
export async function audit(options) {
  const { actorId, action, entity, entityId, before, after, ip } = options;

  if (!actorId || !action || !entity) {
    throw new Error('actorId, action, and entity are required');
  }

  // Get actor role
  let actorRole = null;
  if (actorId) {
    const user = await queryOne(
      `SELECT r.code FROM user_roles ur
       JOIN roles r ON ur.role_id = r.id
       WHERE ur.user_id = ?
       LIMIT 1`,
      [actorId]
    );
    actorRole = user?.code || null;
  }

  // Insert audit log
  const result = await query(
    `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_value, new_value, ip, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
    [
      actorId,
      actorRole,
      action,
      entity,
      entityId,
      before ? JSON.stringify(before) : null,
      after ? JSON.stringify(after) : null,
      ip,
    ]
  );

  return {
    auditId: result.insertId,
  };
}

/**
 * Get audit logs (admin view)
 * @param {object} options
 *   - page: pagination (default 1)
 *   - limit: items per page (default 20)
 *   - entity: filter by entity type (optional)
 *   - action: filter by action (optional)
 * @returns {Promise<{ items, total, page, limit }>}
 */
export async function getAuditLogs(options = {}) {
  const { page = 1, limit = 20, entity, action } = options;
  const offset = (page - 1) * limit;

  let where = '1=1';
  const params = [];

  if (entity) {
    where += ' AND entity_type = ?';
    params.push(entity);
  }

  if (action) {
    where += ' AND action = ?';
    params.push(action);
  }

  // Get total count
  const countResult = await queryOne(`SELECT COUNT(*) as total FROM audit_logs WHERE ${where}`, params);
  const total = countResult.total;

  // Get items
  const items = await query(
    `SELECT * FROM audit_logs WHERE ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items,
    total,
    page,
    limit,
  };
}
