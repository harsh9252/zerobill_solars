import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { rateLimit } from '../../middlewares/rateLimit.js';
import {
  sendOtp,
  verifyOtp,
  selectRole,
  refreshToken,
  logout,
  getMe,
  switchRole,
  adminLogin,
} from './controller.js';
import {
  sendOtpSchema,
  verifyOtpSchema,
  selectRoleSchema,
  refreshTokenSchema,
  switchRoleSchema,
  adminLoginSchema,
} from './schema.js';

const router = Router();

// Rate limit: 10 requests per minute per IP
router.use(rateLimit({ windowMs: 60000, maxRequests: 10 }));

// Public endpoints
router.post('/send-otp', validate(sendOtpSchema), sendOtp);
router.post('/verify-otp', validate(verifyOtpSchema), verifyOtp);
router.post('/admin/login', validate(adminLoginSchema), adminLogin);

// Protected endpoints: requires login token (purpose: role_select)
router.post('/select-role', authenticate, validate(selectRoleSchema), selectRole);

// Protected endpoints: requires access token
router.post('/refresh', validate(refreshTokenSchema), refreshToken);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);
router.post('/switch-role', authenticate, validate(switchRoleSchema), switchRole);

export default router;
