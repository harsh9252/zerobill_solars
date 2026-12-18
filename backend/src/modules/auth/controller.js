import {
  sendOtpService,
  verifyOtpService,
  selectRoleService,
  refreshTokenService,
  logoutService,
  getMeService,
  switchRoleService,
  adminLoginService,
  googleLoginService,
} from './service.js';
import { ok, created, fail, asyncHandler } from '../../utils/response.js';

/** POST /send-otp */
export const sendOtp = asyncHandler(async (req, res, next) => {
  const { phone } = req.body;
  const result = await sendOtpService(phone);
  ok(res, result, 'OTP sent');
});

/** POST /verify-otp */
export const verifyOtp = asyncHandler(async (req, res, next) => {
  const { phone, otp } = req.body;
  const result = await verifyOtpService(phone, otp);
  ok(res, result, 'OTP verified');
});

/** POST /select-role */
export const selectRole = asyncHandler(async (req, res, next) => {
  const { role } = req.body;
  const result = await selectRoleService(req.user.id, role);
  ok(res, result, 'Role selected');
});

/** POST /refresh */
export const refreshToken = asyncHandler(async (req, res, next) => {
  const { refreshToken } = req.body;
  const result = await refreshTokenService(refreshToken);
  ok(res, result, 'Tokens refreshed');
});

/** POST /logout */
export const logout = asyncHandler(async (req, res, next) => {
  const result = await logoutService(req.session.id);
  ok(res, null, 'Logged out');
});

/** GET /me */
export const getMe = asyncHandler(async (req, res, next) => {
  const result = await getMeService(req.user.id);
  ok(res, result, 'User info retrieved');
});

/** POST /switch-role */
export const switchRole = asyncHandler(async (req, res, next) => {
  const { role } = req.body;
  const result = await switchRoleService(req.user.id, role);
  ok(res, result, 'Role switched');
});

/** POST /admin/login */
export const adminLogin = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;
  const result = await adminLoginService(email, password);
  ok(res, result, 'Admin logged in');
});

/** POST /google */
export const googleLogin = asyncHandler(async (req, res, next) => {
  const { accessToken } = req.body;
  const result = await googleLoginService(accessToken);
  ok(res, result, 'Google login successful');
});
