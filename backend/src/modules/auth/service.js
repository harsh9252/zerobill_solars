import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { query, queryOne } from '../../config/db.js';
import { env } from '../../config/env.js';
import { sendOtp as sendOtpAdapter } from '../../adapters/sms.js';
import { badRequest, unauthorized, forbidden } from '../../utils/response.js';
import { canResendOtp, resetPhoneCooldown } from '../../middlewares/rateLimit.js';

/** Get platform settings */
const getSetting = async (key) => {
  const setting = await queryOne('SELECT setting_value FROM platform_settings WHERE setting_key = ?', [key]);
  return setting ? setting.setting_value : null;
};

/** Generate and send OTP */
export const sendOtpService = async (phone) => {
  const otpLength = Number(await getSetting('otp_length'));
  const otpExpiry = Number(await getSetting('otp_expiry_minutes'));
  const resendCooldown = Number(await getSetting('otp_resend_cooldown_seconds'));

  // Check resend cooldown
  const { allowed, resendInSeconds } = canResendOtp(phone, resendCooldown);
  if (!allowed) {
    throw badRequest(`Please wait ${resendInSeconds} seconds before resending`, {
      resendInSeconds,
    });
  }

  // Generate OTP
  let otp;
  if (env.nodeEnv !== 'production' && process.env.DEV_FIXED_OTP) {
    otp = process.env.DEV_FIXED_OTP;
  } else {
    otp = crypto.randomInt(10 ** (otpLength - 1), 10 ** otpLength).toString().padStart(otpLength, '0');
  }

  // Hash and store in DB
  const codeHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + otpExpiry * 60 * 1000);
  const maxAttempts = Number(await getSetting('otp_max_attempts'));

  await query(
    `INSERT INTO otp_codes (phone, code_hash, expires_at, max_attempts) 
     VALUES (?, ?, ?, ?)`,
    [phone, codeHash, expiresAt, maxAttempts]
  );

  // Send OTP via SMS
  await sendOtpAdapter(phone, otp, 'login');

  return { resendInSeconds: 0 };
};

/** Verify OTP and return login token */
export const verifyOtpService = async (phone, otp) => {
  // Find latest unconsumed OTP for this phone
  const otpRecord = await queryOne(
    `SELECT * FROM otp_codes 
     WHERE phone = ? AND purpose = 'login' AND consumed_at IS NULL 
     ORDER BY created_at DESC LIMIT 1`,
    [phone]
  );

  if (!otpRecord) {
    throw badRequest('No OTP found. Please request a new one.');
  }

  // Check if expired
  if (new Date(otpRecord.expires_at) < new Date()) {
    throw badRequest('OTP has expired. Please request a new one.');
  }

  // Check attempts
  if (otpRecord.attempts >= otpRecord.max_attempts) {
    throw badRequest('Maximum OTP attempts exceeded. Please request a new one.');
  }

  // Verify code
  const isValid = await bcrypt.compare(otp, otpRecord.code_hash);
  if (!isValid) {
    // Increment attempts
    await query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?', [otpRecord.id]);
    throw badRequest('Invalid OTP. Please try again.');
  }

  // Mark as consumed
  await query('UPDATE otp_codes SET consumed_at = NOW() WHERE id = ?', [otpRecord.id]);

  // Upsert user
  const existingUser = await queryOne('SELECT * FROM users WHERE phone = ?', [phone]);
  let user;

  if (existingUser) {
    // Check if suspended/deactivated
    if (existingUser.status !== 'active') {
      throw forbidden(`Your account is ${existingUser.status}`);
    }

    user = existingUser;
    // Update phone_verified_at and last_login_at
    await query(
      `UPDATE users 
       SET phone_verified_at = NOW(), last_login_at = NOW() 
       WHERE id = ?`,
      [user.id]
    );
  } else {
    // Create new user
    const result = await query(
      `INSERT INTO users (phone, phone_verified_at, last_login_at) 
       VALUES (?, NOW(), NOW())`,
      [phone]
    );
    user = { id: result.insertId, phone, profile_completed: 0 };
  }

  // Get user roles
  const userRoles = await query(
    `SELECT r.code FROM user_roles ur 
     JOIN roles r ON ur.role_id = r.id 
     WHERE ur.user_id = ?`,
    [user.id]
  );

  // Check if user has vendor role and vendor is suspended
  const hasVendorRole = userRoles.some(r => r.code === 'vendor');
  if (hasVendorRole) {
    const vendor = await queryOne('SELECT kyc_status FROM vendors WHERE user_id = ?', [user.id]);
    if (vendor && vendor.kyc_status === 'suspended') {
      throw forbidden('Your vendor account has been suspended. Please contact support.');
    }
  }

  // Create short-lived login token (10 min, purpose: role_select)
  const loginToken = jwt.sign(
    {
      sub: user.id,
      purpose: 'role_select',
    },
    env.jwtSecret,
    { expiresIn: '10m' }
  );

  // Reset phone cooldown after successful verification
  resetPhoneCooldown(phone);

  return {
    loginToken,
    isNewUser: !existingUser,
    roles: userRoles.map((r) => r.code),
  };
};

/** Verify Google access token and return login token */
export const googleLoginService = async (accessToken) => {
  const googleRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!googleRes.ok) {
    throw unauthorized('Invalid or expired Google token');
  }

  const payload = await googleRes.json();
  const { sub: googleId, email, name, picture } = payload;

  if (!googleId || !email) {
    throw badRequest('Google account did not return an email address');
  }

  const existingUser = await queryOne(
    'SELECT * FROM users WHERE google_id = ? OR email = ? LIMIT 1',
    [googleId, email]
  );

  let user;
  if (existingUser) {
    if (existingUser.status !== 'active') {
      throw forbidden(`Your account is ${existingUser.status}`);
    }

    user = existingUser;
    await query(
      `UPDATE users
       SET google_id = COALESCE(google_id, ?),
           full_name = COALESCE(full_name, ?),
           avatar_path = COALESCE(avatar_path, ?),
           last_login_at = NOW()
       WHERE id = ?`,
      [googleId, name || null, picture || null, user.id]
    );
  } else {
    const result = await query(
      `INSERT INTO users (google_id, email, full_name, avatar_path, last_login_at)
       VALUES (?, ?, ?, ?, NOW())`,
      [googleId, email, name || null, picture || null]
    );
    user = { id: result.insertId, email, profile_completed: 0 };
  }

  const userRoles = await query(
    `SELECT r.code FROM user_roles ur
     JOIN roles r ON ur.role_id = r.id
     WHERE ur.user_id = ?`,
    [user.id]
  );

  const hasVendorRole = userRoles.some((r) => r.code === 'vendor');
  if (hasVendorRole) {
    const vendor = await queryOne('SELECT kyc_status FROM vendors WHERE user_id = ?', [user.id]);
    if (vendor && vendor.kyc_status === 'suspended') {
      throw forbidden('Your vendor account has been suspended. Please contact support.');
    }
  }

  const loginToken = jwt.sign(
    {
      sub: user.id,
      purpose: 'role_select',
    },
    env.jwtSecret,
    { expiresIn: '10m' }
  );

  return {
    loginToken,
    isNewUser: !existingUser,
    roles: userRoles.map((r) => r.code),
  };
};

/** Select role and create session */
export const selectRoleService = async (userId, role) => {
  // Get user
  const user = await queryOne('SELECT * FROM users WHERE id = ?', [userId]);
  if (!user) {
    throw unauthorized('User not found');
  }
  if (user.status !== 'active') {
    throw forbidden(`Your account is ${user.status}`);
  }

  // Check if user has requested role
  const userRole = await queryOne(
    `SELECT ur.*, r.code FROM user_roles ur 
     JOIN roles r ON ur.role_id = r.id 
     WHERE ur.user_id = ? AND r.code = ?`,
    [userId, role]
  );

  if (!userRole) {
    // If first time (new user), insert the role
    const roleRecord = await queryOne('SELECT id FROM roles WHERE code = ?', [role]);
    if (!roleRecord) {
      throw badRequest('Invalid role');
    }

    await query('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', [userId, roleRecord.id]);
  }

  // If selecting vendor role, check if vendor account is suspended
  if (role === 'vendor') {
    const vendor = await queryOne('SELECT kyc_status FROM vendors WHERE user_id = ?', [userId]);
    if (vendor && vendor.kyc_status === 'suspended') {
      throw forbidden('Your vendor account has been suspended. Please contact support.');
    }
  }

  // Create session
  const refreshToken = crypto.randomBytes(48).toString('hex');
  const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  const refreshExpires = env.refreshExpiresDays;
  const expiresAt = new Date(Date.now() + refreshExpires * 24 * 60 * 60 * 1000);

  const sessionResult = await query(
    `INSERT INTO sessions (user_id, refresh_token_hash, active_role, expires_at) 
     VALUES (?, ?, ?, ?)`,
    [userId, refreshTokenHash, role, expiresAt]
  );

  // Create access token
  const accessToken = jwt.sign(
    {
      sub: userId,
      role,
      sid: sessionResult.insertId,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpires }
  );

  // Determine next step
  let nextStep = 'dashboard';
  if (role === 'customer') {
    if (!user.profile_completed) {
      nextStep = 'create_profile';
    }
  } else if (role === 'vendor') {
    // Check if vendor profile exists and is verified
    const vendorProfile = await queryOne(
      'SELECT kyc_status FROM vendors WHERE user_id = ?',
      [userId]
    );
    if (!vendorProfile) {
      nextStep = 'vendor_onboarding';
    } else if (vendorProfile.kyc_status === 'pending') {
      nextStep = 'vendor_onboarding';
    }
  }

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      phone: user.phone,
      fullName: user.full_name,
      profileCompleted: user.profile_completed,
    },
    activeRole: role,
    nextStep,
  };
};

/** Refresh tokens: revoke old, issue new */
export const refreshTokenService = async (oldRefreshToken) => {
  if (!oldRefreshToken) {
    throw badRequest('Refresh token is required');
  }

  const refreshTokenHash = crypto.createHash('sha256').update(oldRefreshToken).digest('hex');

  // Find session
  const session = await queryOne(
    `SELECT * FROM sessions 
     WHERE refresh_token_hash = ? AND revoked_at IS NULL`,
    [refreshTokenHash]
  );

  if (!session) {
    throw unauthorized('Refresh token not found or revoked');
  }

  if (new Date(session.expires_at) < new Date()) {
    throw unauthorized('Refresh token expired');
  }

  // Get user
  const user = await queryOne('SELECT * FROM users WHERE id = ?', [session.user_id]);
  if (!user || user.status !== 'active') {
    throw unauthorized('User not found or inactive');
  }

  // Revoke old session
  await query('UPDATE sessions SET revoked_at = NOW() WHERE id = ?', [session.id]);

  // Create new session
  const newRefreshToken = crypto.randomBytes(48).toString('hex');
  const newRefreshTokenHash = crypto.createHash('sha256').update(newRefreshToken).digest('hex');
  const refreshExpires = env.refreshExpiresDays;
  const expiresAt = new Date(Date.now() + refreshExpires * 24 * 60 * 60 * 1000);

  const newSessionResult = await query(
    `INSERT INTO sessions (user_id, refresh_token_hash, active_role, expires_at) 
     VALUES (?, ?, ?, ?)`,
    [session.user_id, newRefreshTokenHash, session.active_role, expiresAt]
  );

  // Create new access token
  const accessToken = jwt.sign(
    {
      sub: session.user_id,
      role: session.active_role,
      sid: newSessionResult.insertId,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpires }
  );

  return {
    accessToken,
    refreshToken: newRefreshToken,
  };
};

/** Logout: revoke session */
export const logoutService = async (sessionId) => {
  await query('UPDATE sessions SET revoked_at = NOW() WHERE id = ?', [sessionId]);
  return { message: 'Logged out' };
};

/** Get current user info */
export const getMeService = async (userId) => {
  const user = await queryOne('SELECT * FROM users WHERE id = ?', [userId]);
  if (!user) {
    throw unauthorized('User not found');
  }

  const userRoles = await query(
    `SELECT r.code FROM user_roles ur 
     JOIN roles r ON ur.role_id = r.id 
     WHERE ur.user_id = ?`,
    [userId]
  );

  const session = await queryOne(
    `SELECT active_role FROM sessions 
     WHERE user_id = ? AND revoked_at IS NULL 
     ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );

  return {
    user: {
      id: user.id,
      phone: user.phone,
      email: user.email,
      fullName: user.full_name,
      accountType: user.account_type,
      status: user.status,
      profileCompleted: user.profile_completed,
    },
    roles: userRoles.map((r) => r.code),
    activeRole: session?.active_role || null,
  };
};

/** Switch role (only if user has the role) */
export const switchRoleService = async (userId, role) => {
  const user = await queryOne('SELECT * FROM users WHERE id = ?', [userId]);
  if (!user) {
    throw unauthorized('User not found');
  }

  // Check if user has the role
  const userRole = await queryOne(
    `SELECT 1 FROM user_roles ur 
     JOIN roles r ON ur.role_id = r.id 
     WHERE ur.user_id = ? AND r.code = ?`,
    [userId, role]
  );

  if (!userRole) {
    throw forbidden('User does not have this role');
  }

  // Update active role in current session
  // (This assumes the current session is passed in req.session)
  // For now, we'll create a new session with the new role

  const refreshToken = crypto.randomBytes(48).toString('hex');
  const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  const refreshExpires = env.refreshExpiresDays;
  const expiresAt = new Date(Date.now() + refreshExpires * 24 * 60 * 60 * 1000);

  const sessionResult = await query(
    `INSERT INTO sessions (user_id, refresh_token_hash, active_role, expires_at) 
     VALUES (?, ?, ?, ?)`,
    [userId, refreshTokenHash, role, expiresAt]
  );

  const accessToken = jwt.sign(
    {
      sub: userId,
      role,
      sid: sessionResult.insertId,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpires }
  );

  return {
    accessToken,
    activeRole: role,
  };
};

/** Admin login */
export const adminLoginService = async (email, password) => {
  const user = await queryOne('SELECT * FROM users WHERE email = ?', [email]);
  if (!user) {
    throw unauthorized('Invalid credentials');
  }

  if (!user.password_hash) {
    throw unauthorized('Invalid credentials');
  }

  if (user.status !== 'active') {
    throw forbidden(`Account is ${user.status}`);
  }

  // Check if user has admin role
  const hasAdmin = await queryOne(
    `SELECT 1 FROM user_roles ur 
     JOIN roles r ON ur.role_id = r.id 
     WHERE ur.user_id = ? AND r.is_admin = 1 
     LIMIT 1`,
    [user.id]
  );

  if (!hasAdmin) {
    throw unauthorized('Invalid credentials');
  }

  // Verify password
  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    throw unauthorized('Invalid credentials');
  }

  // Create session
  const refreshToken = crypto.randomBytes(48).toString('hex');
  const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  const refreshExpires = env.refreshExpiresDays;
  const expiresAt = new Date(Date.now() + refreshExpires * 24 * 60 * 60 * 1000);

  // Get admin role
  const adminRole = await queryOne(
    `SELECT r.code FROM user_roles ur 
     JOIN roles r ON ur.role_id = r.id 
     WHERE ur.user_id = ? AND r.is_admin = 1 
     LIMIT 1`,
    [user.id]
  );

  const sessionResult = await query(
    `INSERT INTO sessions (user_id, refresh_token_hash, active_role, expires_at) 
     VALUES (?, ?, ?, ?)`,
    [user.id, refreshTokenHash, adminRole.code, expiresAt]
  );

  // Get permissions FIRST
  const permissions = await query(
    `SELECT p.code FROM user_roles ur
     JOIN role_permissions rp ON ur.role_id = rp.role_id
     JOIN permissions p ON rp.permission_id = p.id
     WHERE ur.user_id = ?`,
    [user.id]
  );

  // Create access token WITH permissions
  const accessToken = jwt.sign(
    {
      sub: user.id,
      role: adminRole.code,
      sid: sessionResult.insertId,
      user: {
        id: user.id,
        email: user.email,
      },
      permissions: permissions.map(p => p.code),
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpires }
  );

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
    },
    activeRole: adminRole.code,
    permissions: permissions.map((p) => p.code),
  };
};
