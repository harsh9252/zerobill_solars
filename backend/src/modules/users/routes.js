// Customer routes: /api/v1/customer
import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { rateLimit } from '../../middlewares/rateLimit.js';
import { uploader } from '../../middlewares/upload.js';
import {
  setProfileType,
  updateProfile,
  getProfile,
  uploadAvatar,
  changePhone,
  confirmPhoneChange,
  changeEmail,
  createAddress,
  listAddresses,
  updateAddress,
  deleteAddress,
  getNotificationPreferences,
  updateNotificationPreferences,
  setLanguage,
  deactivateAccount,
  deleteAccount,
  getDashboardSummary,
} from './controller.js';
import {
  setProfileTypeSchema,
  updateProfileSchema,
  changePhoneSchema,
  verifyPhoneOtpSchema,
  changeEmailSchema,
  addressSchema,
  addressIdSchema,
  preferencesSchema,
  languageSchema,
} from './schema.js';

const router = Router();
const avatarUpload = uploader({ folder: 'avatars', types: 'image', maxMB: 2 });

// Rate limit: 100 requests per minute per IP
router.use(rateLimit({ windowMs: 60000, maxRequests: 100 }));

// All endpoints require authentication + customer role
router.use(authenticate, requireRole('customer'));

// Profile management
router.put('/profile/type', validate(setProfileTypeSchema), setProfileType);
router.put('/profile', validate(updateProfileSchema), updateProfile);
router.get('/profile', getProfile);
router.post('/profile/avatar', avatarUpload.single('avatar'), uploadAvatar);

// Phone management
router.patch('/profile/phone', validate(changePhoneSchema), changePhone);
router.post('/profile/phone/confirm', validate(verifyPhoneOtpSchema), confirmPhoneChange);

// Email management
router.patch('/profile/email', validate(changeEmailSchema), changeEmail);

// Address management (CRUD)
router.post('/addresses', validate(addressSchema), createAddress);
router.get('/addresses', listAddresses);
router.put('/addresses/:id', validate(addressIdSchema.merge(addressSchema)), updateAddress);
router.delete('/addresses/:id', validate(addressIdSchema), deleteAddress);

// Notification preferences
router.get('/notification-preferences', getNotificationPreferences);
router.put('/notification-preferences', validate(preferencesSchema), updateNotificationPreferences);

// Language
router.put('/language', validate(languageSchema), setLanguage);

// Account deletion
router.post('/account/deactivate', deactivateAccount);
router.delete('/account', deleteAccount);

// Dashboard summary
router.get('/dashboard-summary', getDashboardSummary);

export default router;
