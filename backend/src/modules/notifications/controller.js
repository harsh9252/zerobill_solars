// Notifications controller: manage user notifications and preferences
import { query, queryOne } from '../../config/db.js';
import { getNotifications as getNotificationsService } from '../../services/notify.js';
import { ok, fail, notFound } from '../../utils/response.js';

/**
 * GET / - Get user notifications with pagination
 * Query: page, limit, unreadOnly
 */
export const getNotifications = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, unreadOnly = false } = req.query;
    const result = await getNotificationsService(req.user.id, {
      page: parseInt(page),
      limit: parseInt(limit),
      unreadOnly: unreadOnly === 'true',
    });

    ok(res, { notifications: result.items, pagination: { page: result.page, limit: result.limit, total: result.total, unreadCount: result.unreadCount } });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /:id/read - Mark notification as read
 */
export const markNotificationRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Verify notification belongs to user
    const notification = await queryOne(
      'SELECT id FROM notifications WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );

    if (!notification) {
      throw notFound('Notification not found');
    }

    // Mark as read
    await query('UPDATE notifications SET read_at = NOW() WHERE id = ?', [id]);

    ok(res, null, 'Notification marked as read');
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /read-all - Mark all notifications as read
 */
export const markAllRead = async (req, res, next) => {
  try {
    await query('UPDATE notifications SET read_at = NOW() WHERE user_id = ? AND read_at IS NULL', [
      req.user.id,
    ]);

    ok(res, null, 'All notifications marked as read');
  } catch (err) {
    next(err);
  }
};

/**
 * GET /preferences - Get user notification preferences
 */
export const getPreferences = async (req, res, next) => {
  try {
    const preferences = await queryOne(
      'SELECT in_app, email, sms FROM notification_preferences WHERE user_id = ?',
      [req.user.id]
    );

    // Return defaults if not set
    ok(res, {
      preferences: {
        in_app: preferences?.in_app !== false,
        email: preferences?.email !== false,
        sms: preferences?.sms !== false,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /preferences - Update user notification preferences
 * Body: { in_app, email, sms }
 */
export const setPreferences = async (req, res, next) => {
  try {
    const { in_app, email, sms } = req.body;

    // Upsert preferences
    await query(
      `INSERT INTO notification_preferences (user_id, in_app, email, sms, updated_at)
       VALUES (?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
       in_app = VALUES(in_app), email = VALUES(email), sms = VALUES(sms), updated_at = NOW()`,
      [req.user.id, in_app, email, sms]
    );

    ok(res, { preferences: { in_app, email, sms } });
  } catch (err) {
    next(err);
  }
};
