import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { authenticate } from '../../middlewares/auth.js';
import { rateLimit } from '../../middlewares/rateLimit.js';
import { getNotifications, markNotificationRead, markAllRead, getPreferences, setPreferences } from './controller.js';
import {
  markReadSchema,
  markAllReadSchema,
  getNotificationsSchema,
  preferencesSchema,
} from './schema.js';

const router = Router();

// Rate limit: 100 requests per minute per IP
router.use(rateLimit({ windowMs: 60000, maxRequests: 100 }));

// All endpoints require authentication
router.use(authenticate);

// Get notifications
router.get('/', validate(getNotificationsSchema), getNotifications);

// Mark single notification as read
router.patch('/:id/read', validate(markReadSchema), markNotificationRead);

// Mark all notifications as read
router.patch('/read-all', validate(markAllReadSchema), markAllRead);

// Get notification preferences
router.get('/preferences', getPreferences);

// Update notification preferences
router.put('/preferences', validate(preferencesSchema), setPreferences);

export default router;
