// Notifications service: send notifications via channels (in-app, email, sms)
import { query, queryOne } from '../config/db.js';
import { sendSms } from '../adapters/sms.js';
import { sendEmail } from '../adapters/email.js';

/**
 * Render template with {{placeholder}} substitution
 * @param {string} template - template string with {{key}} placeholders
 * @param {object} data - data object for substitution
 * @returns {string}
 */
function renderTemplate(template, data = {}) {
  if (!template) return '';
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => data[key] ?? match);
}

/**
 * Send notification to a user
 * @param {object} options
 *   - userId (required): user ID
 *   - templateKey (required): key to look up in notification_templates
 *   - title: override title (if not, use template)
 *   - body: override body (if not, use template)
 *   - data: JSON data for deep links { projectCode, requirementId, ... }
 *   - channels: array of channels to send ('in_app', 'email', 'sms'), or null to auto-detect from preferences
 *   - substitutions: object for {{placeholder}} rendering
 * @returns {Promise<{ notificationId, channels: { in_app, email, sms } }>}
 */
export async function notify(options) {
  const { userId, templateKey, title, body, data, channels, substitutions = {} } = options;

  if (!userId || !templateKey) {
    throw new Error('userId and templateKey are required');
  }

  // Get user
  const user = await queryOne('SELECT email, phone FROM users WHERE id = ?', [userId]);
  if (!user) {
    throw new Error(`User ${userId} not found`);
  }

  // Get template
  const templates = await query(
    'SELECT channel, subject, body as template_body FROM notification_templates WHERE template_key = ? AND is_active = 1',
    [templateKey]
  );

  if (!templates.length) {
    throw new Error(`Template ${templateKey} not found or inactive`);
  }

  // Build templates map by channel
  const templateMap = {};
  for (const t of templates) {
    templateMap[t.channel] = {
      subject: t.subject,
      body: t.template_body,
    };
  }

  // Get user preferences
  const preferences = await queryOne(
    'SELECT in_app, email, sms FROM notification_preferences WHERE user_id = ? LIMIT 1',
    [userId]
  );

  // Determine channels to send
  let targetChannels = channels;
  if (!targetChannels) {
    targetChannels = [];
    if (preferences?.in_app !== false) targetChannels.push('in_app');
    if (preferences?.email !== false && user.email) targetChannels.push('email');
    if (preferences?.sms !== false && user.phone) targetChannels.push('sms');
  }

  // Render title and body
  const finalTitle = title || renderTemplate(templateMap.in_app?.subject, substitutions) || 'Notification';
  const finalBody = body || renderTemplate(templateMap.in_app?.body, substitutions) || '';

  // Insert into notifications (always in-app)
  const result = await query(
    `INSERT INTO notifications (user_id, template_key, title, body, data, created_at)
     VALUES (?, ?, ?, ?, ?, NOW())`,
    [userId, templateKey, finalTitle, finalBody, JSON.stringify(data || {})]
  );

  const notificationId = result.insertId;
  const sentChannels = { in_app: true, email: false, sms: false };

  // Send email
  if (targetChannels.includes('email') && user.email && templateMap.email) {
    try {
      const emailSubject = renderTemplate(templateMap.email.subject, substitutions);
      const emailBody = renderTemplate(templateMap.email.body, substitutions);
      await sendEmail({
        to: user.email,
        subject: emailSubject,
        text: emailBody,
        html: emailBody, // Replace with HTML version if needed
      });
      sentChannels.email = true;
    } catch (err) {
      console.error(`Failed to send email notification to ${user.email}:`, err);
    }
  }

  // Send SMS
  if (targetChannels.includes('sms') && user.phone && templateMap.sms) {
    try {
      const smsBody = renderTemplate(templateMap.sms.body, substitutions);
      await sendSms(user.phone, smsBody);
      sentChannels.sms = true;
    } catch (err) {
      console.error(`Failed to send SMS notification to ${user.phone}:`, err);
    }
  }

  return {
    notificationId,
    channels: sentChannels,
  };
}

/**
 * Notify all admins with a specific permission
 * @param {string} permissionCode - e.g. 'vendors.kyc.review'
 * @param {object} options - same as notify() but without userId
 * @returns {Promise<{ admin_id: { notificationId, channels } }>}
 */
export async function notifyAdmins(permissionCode, options) {
  if (!permissionCode) {
    throw new Error('permissionCode is required');
  }

  // Get all admins with this permission and active status
  const admins = await query(
    `SELECT DISTINCT u.id FROM users u
     JOIN user_roles ur ON u.id = ur.user_id
     JOIN roles r ON ur.role_id = r.id
     JOIN role_permissions rp ON r.id = rp.role_id
     JOIN permissions p ON rp.permission_id = p.id
     WHERE r.is_admin = 1 AND u.status = 'active' AND p.code = ?`,
    [permissionCode]
  );

  const results = {};
  for (const admin of admins) {
    try {
      const result = await notify({ ...options, userId: admin.id });
      results[admin.id] = result;
    } catch (err) {
      console.error(`Failed to notify admin ${admin.id}:`, err);
    }
  }

  return results;
}

/**
 * Retrieve notifications for a user
 * @param {BigInt} userId
 * @param {object} options
 *   - page: pagination (default 1)
 *   - limit: items per page (default 10)
 *   - unreadOnly: boolean (default false)
 * @returns {Promise<{ items, total, unreadCount }>}
 */
export async function getNotifications(userId, options = {}) {
  const { page = 1, limit = 10, unreadOnly = false } = options;
  const offset = (page - 1) * limit;

  let where = 'user_id = ?';
  const params = [userId];

  if (unreadOnly) {
    where += ' AND read_at IS NULL';
  }

  // Get total count
  const countResult = await queryOne(`SELECT COUNT(*) as total FROM notifications WHERE ${where}`, params);
  const total = countResult.total;

  // Get items
  const items = await query(
    `SELECT * FROM notifications WHERE ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  // Get unread count
  const unreadResult = await queryOne(
    'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND read_at IS NULL',
    [userId]
  );

  return {
    items,
    total,
    page,
    limit,
    unreadCount: unreadResult.count,
  };
}
