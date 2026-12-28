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
  googleLogin,
  register,
  loginWithPassword,
  forgotPassword,
  resetPassword,
  changePassword,
  deactivateAccount,
} from './controller.js';
import {
  sendOtpSchema,
  verifyOtpSchema,
  selectRoleSchema,
  refreshTokenSchema,
  switchRoleSchema,
  adminLoginSchema,
  googleLoginSchema,
  registerSchema,
  loginWithPasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  deactivateAccountSchema,
} from './schema.js';

const router = Router();

// Rate limit: 60 requests per minute per IP
router.use(rateLimit({ windowMs: 60000, maxRequests: 60 }));

// Public endpoints
router.post('/send-otp', validate(sendOtpSchema), sendOtp);
router.post('/verify-otp', validate(verifyOtpSchema), verifyOtp);
router.post('/google', validate(googleLoginSchema), googleLogin);
router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginWithPasswordSchema), loginWithPassword);
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), resetPassword);
router.post('/admin/login', validate(adminLoginSchema), adminLogin);

// Protected endpoints: requires login token (purpose: role_select)
router.post('/select-role', authenticate, validate(selectRoleSchema), selectRole);

// Protected endpoints: requires access token
router.post('/refresh', validate(refreshTokenSchema), refreshToken);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);
router.post('/switch-role', authenticate, validate(switchRoleSchema), switchRole);
router.post('/change-password', authenticate, validate(changePasswordSchema), changePassword);
router.post('/deactivate-account', authenticate, validate(deactivateAccountSchema), deactivateAccount);

export default router;
