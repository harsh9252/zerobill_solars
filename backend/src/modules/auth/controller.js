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
  registerService,
  loginWithPasswordService,
  forgotPasswordService,
  resetPasswordService,
  changePasswordService,
  deactivateAccountService,
} from './service.js';
import { ok, created, fail, asyncHandler } from '../../utils/response.js';

/** POST /send-otp */
export const sendOtp = asyncHandler(async (req, res, next) => {
  const { phone, email } = req.body;
  const result = await sendOtpService({ phone, email });
  ok(res, result, 'OTP sent');
});

/** POST /verify-otp */
export const verifyOtp = asyncHandler(async (req, res, next) => {
  const { phone, email, otp, registerEmail, registerPhone } = req.body;
  const result = await verifyOtpService({ phone, email, otp, registerEmail, registerPhone });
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

/** POST /register */
export const register = asyncHandler(async (req, res, next) => {
  const { phone, email, password, fullName } = req.body;
  const result = await registerService({ phone, email, password, fullName });
  created(res, result, 'Registration initiated. Please verify your mobile number with OTP.');
});

/** POST /login */
export const loginWithPassword = asyncHandler(async (req, res, next) => {
  const { identifier, password } = req.body;
  const result = await loginWithPasswordService({ identifier, password });
  ok(res, result, 'Login successful');
});

/** POST /forgot-password */
export const forgotPassword = asyncHandler(async (req, res, next) => {
  const { identifier } = req.body;
  const result = await forgotPasswordService({ identifier });
  ok(res, result, 'Password reset OTP sent');
});

/** POST /reset-password */
export const resetPassword = asyncHandler(async (req, res, next) => {
  const { identifier, otp, newPassword } = req.body;
  const result = await resetPasswordService({ identifier, otp, newPassword });
  ok(res, result, 'Password reset successful');
});

/** POST /change-password */
export const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  const result = await changePasswordService(req.user.id, { currentPassword, newPassword });
  ok(res, result, 'Password changed successfully');
});

/** POST /deactivate-account */
export const deactivateAccount = asyncHandler(async (req, res, next) => {
  const { action } = req.body;
  const result = await deactivateAccountService(req.user.id, action);
  ok(res, result, action === 'delete' ? 'Account deleted' : 'Account deactivated');
});
