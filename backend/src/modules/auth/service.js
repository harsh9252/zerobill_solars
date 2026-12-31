import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { query, queryOne } from '../../config/db.js';
import { env } from '../../config/env.js';
import { sendOtp as sendOtpAdapter } from '../../adapters/sms.js';
import { sendEmail } from '../../adapters/email.js';
import { badRequest, unauthorized, forbidden } from '../../utils/response.js';
import { canResendOtp, resetPhoneCooldown } from '../../middlewares/rateLimit.js';

/** Get vendor KYC status for owner or active internal employee */
const getVendorKycStatus = async (userId) => {
  const ownVendor = await queryOne('SELECT kyc_status FROM vendors WHERE user_id = ?', [userId]);
  if (ownVendor) return ownVendor;
  return queryOne(
    `SELECT v.kyc_status
     FROM vendor_employees ve
     JOIN vendors v ON v.id = ve.vendor_id
     WHERE ve.user_id = ? AND ve.is_active = 1
     LIMIT 1`,
    [userId]
  );
};

/** Get platform settings */
const getSetting = async (key) => {
  const setting = await queryOne('SELECT setting_value FROM platform_settings WHERE setting_key = ?', [key]);
  return setting ? setting.setting_value : null;
};

/** Generate and send OTP */
export const sendOtpService = async ({ phone, email }) => {
  const identifier = phone || email?.toLowerCase().trim();
  const isEmail = !phone && Boolean(email);

  const otpLength = Number(await getSetting('otp_length'));
  const otpExpiry = Number(await getSetting('otp_expiry_minutes'));
  const resendCooldown = Number(await getSetting('otp_resend_cooldown_seconds'));

  // Check resend cooldown
  const { allowed, resendInSeconds } = canResendOtp(identifier, resendCooldown);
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
    `INSERT INTO otp_codes (phone, email, code_hash, expires_at, max_attempts) 
     VALUES (?, ?, ?, ?, ?)`,
    [phone || null, isEmail ? identifier : null, codeHash, expiresAt, maxAttempts]
  );

  // Send OTP via Email or SMS
  if (isEmail) {
    await sendEmail({
      to: identifier,
      subject: 'Your Zero Bills Login OTP',
      text: `Your Zero Bills verification code is ${otp}. It expires in ${otpExpiry} minutes.`,
      html: `
        <div style="margin:0;padding:0;background-color:#f4f7f5;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:36px 16px;">
            <tr>
              <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(15,23,42,0.08);border:1px solid #e2e8f0;">
                  <tr>
                    <td style="background:linear-gradient(135deg,#0f766e 0%,#059669 100%);padding:28px 32px;text-align:center;">
                      <div style="font-size:22px;font-weight:700;color:#ffffff;letter-spacing:0.3px;">Zero Bills</div>
                      <div style="font-size:13px;color:#d1fae5;margin-top:4px;">Solar &amp; Battery Marketplace</div>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:32px;">
                      <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#0f172a;">Verify your login</h1>
                      <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#475569;">
                        Use the one-time password (OTP) below to sign in to your Zero Bills account.
                      </p>
                      <div style="background-color:#f0fdf4;border:1.5px dashed #10b981;border-radius:12px;padding:20px;text-align:center;margin-bottom:24px;">
                        <div style="font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1.2px;color:#047857;margin-bottom:8px;">
                          Your Verification Code
                        </div>
                        <div style="font-size:34px;font-weight:800;letter-spacing:8px;color:#064e3b;font-family:'Courier New',Courier,monospace;">
                          ${otp}
                        </div>
                      </div>
                      <p style="margin:0 0 8px;font-size:14px;color:#475569;">
                        ⏱️ This code expires in <strong>${otpExpiry} minutes</strong>.
                      </p>
                      <p style="margin:0;font-size:13px;line-height:1.5;color:#64748b;">
                        If you didn't request this code, you can safely ignore this email. Never share your OTP with anyone.
                      </p>
                    </td>
                  </tr>
                  <tr>
                    <td style="background-color:#f8fafc;padding:18px 32px;text-align:center;border-top:1px solid #e2e8f0;">
                      <div style="font-size:12px;color:#94a3b8;">
                        © ${new Date().getFullYear()} Zero Bills Energy. All rights reserved.
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </div>
      `,
    });
  } else {
    await sendOtpAdapter(phone, otp, 'login');
  }

  return { resendInSeconds: 0 };
};

/** Verify OTP and return login token */
export const verifyOtpService = async ({ phone, email, otp, registerEmail, registerPhone }) => {
  const normalizedEmail = email ? email.toLowerCase().trim() : null;
  const normalizedRegisterEmail = registerEmail ? registerEmail.toLowerCase().trim() : null;
  const isEmail = !phone && Boolean(normalizedEmail);
  const identifier = phone || normalizedEmail;

  // Find latest unconsumed OTP for this phone or email
  const otpRecord = await queryOne(
    isEmail
      ? `SELECT * FROM otp_codes 
         WHERE email = ? AND purpose = 'login' AND consumed_at IS NULL 
         ORDER BY created_at DESC LIMIT 1`
      : `SELECT * FROM otp_codes 
         WHERE phone = ? AND purpose = 'login' AND consumed_at IS NULL 
         ORDER BY created_at DESC LIMIT 1`,
    [identifier]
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
  const existingUser = await queryOne(
    isEmail ? 'SELECT * FROM users WHERE email = ?' : 'SELECT * FROM users WHERE phone = ?',
    [identifier]
  );
  let user;

  if (existingUser) {
    // Check if suspended/deactivated
    if (existingUser.status !== 'active') {
      throw forbidden(`Your account is ${existingUser.status}`);
    }

    user = existingUser;
    if (isEmail) {
      await query(
        `UPDATE users 
         SET email_verified_at = NOW(), last_login_at = NOW() 
         WHERE id = ?`,
        [user.id]
      );
    } else {
      await query(
        `UPDATE users 
         SET phone_verified_at = NOW(), last_login_at = NOW() 
         WHERE id = ?`,
        [user.id]
      );
      if (normalizedRegisterEmail && !user.email) {
        const emailOwner = await queryOne('SELECT id FROM users WHERE email = ?', [normalizedRegisterEmail]);
        if (!emailOwner) {
          await query('UPDATE users SET email = ? WHERE id = ?', [normalizedRegisterEmail, user.id]);
        }
      }
    }
  } else {
    // Create new user with both phone and email if provided
    const finalPhone = phone || registerPhone || null;
    const finalEmail = isEmail ? normalizedEmail : (normalizedRegisterEmail || null);

    if (finalEmail) {
      const emailOwner = await queryOne('SELECT id FROM users WHERE email = ?', [finalEmail]);
      if (emailOwner) {
        throw badRequest('An account with this email already exists. Please log in with email.');
      }
    }
    if (finalPhone) {
      const phoneOwner = await queryOne('SELECT id FROM users WHERE phone = ?', [finalPhone]);
      if (phoneOwner) {
        throw badRequest('An account with this phone number already exists. Please log in with phone.');
      }
    }

    const result = await query(
      `INSERT INTO users (phone, email, phone_verified_at, email_verified_at, last_login_at) 
       VALUES (?, ?, ?, ?, NOW())`,
      [
        finalPhone,
        finalEmail,
        !isEmail && finalPhone ? new Date() : null,
        isEmail && finalEmail ? new Date() : null,
      ]
    );
    user = { id: result.insertId, phone: finalPhone, email: finalEmail, profile_completed: 0 };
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
    const vendor = await getVendorKycStatus(user.id);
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

  // Reset cooldown after successful verification
  resetPhoneCooldown(identifier);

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
    const vendor = await getVendorKycStatus(user.id);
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
    const vendor = await getVendorKycStatus(userId);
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
    const vendorProfile = await getVendorKycStatus(userId);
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
    throw forbidden(`You do not have permission to switch to the ${role} role.`);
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

/** Register using mobile number, email address, and password, then send mobile OTP */
export const registerService = async ({ phone, email, password, fullName }) => {
  const normalizedEmail = email.toLowerCase().trim();

  const existingPhone = await queryOne('SELECT id, phone_verified_at FROM users WHERE phone = ?', [phone]);
  if (existingPhone && existingPhone.phone_verified_at) {
    throw badRequest('An account with this mobile number already exists. Please login.');
  }

  const existingEmail = await queryOne('SELECT id, phone FROM users WHERE email = ?', [normalizedEmail]);
  if (existingEmail && (!existingPhone || existingEmail.id !== existingPhone.id)) {
    throw badRequest('An account with this email address already exists. Please login.');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  if (existingPhone && !existingPhone.phone_verified_at) {
    await query(
      `UPDATE users SET email = ?, password_hash = ?, full_name = COALESCE(?, full_name) WHERE id = ?`,
      [normalizedEmail, passwordHash, fullName || null, existingPhone.id]
    );
  } else {
    await query(
      `INSERT INTO users (phone, email, password_hash, full_name) VALUES (?, ?, ?, ?)`,
      [phone, normalizedEmail, passwordHash, fullName || null]
    );
  }

  await sendOtpService({ phone });
  return { phone, email: normalizedEmail };
};

/** Secure login using registered credentials (email or mobile number + password) */
export const loginWithPasswordService = async ({ identifier, password }) => {
  const trimmed = identifier.trim();
  const isPhone = /^[6-9]\d{9}$/.test(trimmed);
  const user = await queryOne(
    isPhone ? 'SELECT * FROM users WHERE phone = ?' : 'SELECT * FROM users WHERE email = ?',
    [isPhone ? trimmed : trimmed.toLowerCase()]
  );

  if (!user || !user.password_hash) {
    throw unauthorized('Invalid credentials');
  }

  if (user.status !== 'active') {
    throw forbidden(`Your account is ${user.status}`);
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw unauthorized('Invalid credentials');
  }

  await query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);

  const userRoles = await query(
    `SELECT r.code FROM user_roles ur 
     JOIN roles r ON ur.role_id = r.id 
     WHERE ur.user_id = ?`,
    [user.id]
  );

  const hasVendorRole = userRoles.some(r => r.code === 'vendor');
  if (hasVendorRole) {
    const vendor = await getVendorKycStatus(user.id);
    if (vendor && vendor.kyc_status === 'suspended') {
      throw forbidden('Your vendor account has been suspended. Please contact support.');
    }
  }

  const loginToken = jwt.sign(
    { sub: user.id, purpose: 'role_select' },
    env.jwtSecret,
    { expiresIn: '10m' }
  );

  return {
    loginToken,
    isNewUser: false,
    roles: userRoles.map(r => r.code),
  };
};

/** Forgot password: send OTP with purpose='reset' to registered phone or email */
export const forgotPasswordService = async ({ identifier }) => {
  const trimmed = identifier.trim();
  const isPhone = /^[6-9]\d{9}$/.test(trimmed);
  const normalized = isPhone ? trimmed : trimmed.toLowerCase();

  const user = await queryOne(
    isPhone ? 'SELECT id, phone, email, status FROM users WHERE phone = ?' : 'SELECT id, phone, email, status FROM users WHERE email = ?',
    [normalized]
  );

  if (!user) {
    throw badRequest('No account found with this mobile number or email');
  }
  if (user.status !== 'active') {
    throw forbidden(`Your account is ${user.status}`);
  }

  const otpLength = Number(await getSetting('otp_length'));
  const otpExpiry = Number(await getSetting('otp_expiry_minutes'));
  const resendCooldown = Number(await getSetting('otp_resend_cooldown_seconds'));

  const { allowed, resendInSeconds } = canResendOtp(`reset:${normalized}`, resendCooldown);
  if (!allowed) {
    throw badRequest(`Please wait ${resendInSeconds} seconds before resending`, { resendInSeconds });
  }

  const otp = (env.nodeEnv !== 'production' && process.env.DEV_FIXED_OTP)
    ? process.env.DEV_FIXED_OTP
    : crypto.randomInt(10 ** (otpLength - 1), 10 ** otpLength).toString().padStart(otpLength, '0');

  const codeHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + otpExpiry * 60 * 1000);
  const maxAttempts = Number(await getSetting('otp_max_attempts'));

  await query(
    `INSERT INTO otp_codes (phone, email, purpose, code_hash, expires_at, max_attempts) 
     VALUES (?, ?, 'reset', ?, ?, ?)`,
    [isPhone ? normalized : null, isPhone ? null : normalized, codeHash, expiresAt, maxAttempts]
  );

  if (isPhone) {
    await sendOtpAdapter(normalized, otp, 'reset');
  } else {
    await sendEmail({
      to: normalized,
      subject: 'Zero Bills Password Reset OTP',
      text: `Your password reset OTP is ${otp}. It expires in ${otpExpiry} minutes.`,
      html: `<p>Your password reset OTP is <strong>${otp}</strong>. It expires in ${otpExpiry} minutes.</p>`,
    });
  }

  return { channel: isPhone ? 'phone' : 'email' };
};

/** Reset password after verifying OTP */
export const resetPasswordService = async ({ identifier, otp, newPassword }) => {
  const trimmed = identifier.trim();
  const isPhone = /^[6-9]\d{9}$/.test(trimmed);
  const normalized = isPhone ? trimmed : trimmed.toLowerCase();

  const otpRecord = await queryOne(
    isPhone
      ? `SELECT * FROM otp_codes WHERE phone = ? AND purpose = 'reset' AND consumed_at IS NULL ORDER BY created_at DESC LIMIT 1`
      : `SELECT * FROM otp_codes WHERE email = ? AND purpose = 'reset' AND consumed_at IS NULL ORDER BY created_at DESC LIMIT 1`,
    [normalized]
  );

  if (!otpRecord) {
    throw badRequest('No password reset OTP found. Please request a new one.');
  }
  if (new Date(otpRecord.expires_at) < new Date()) {
    throw badRequest('OTP has expired. Please request a new one.');
  }
  if (otpRecord.attempts >= otpRecord.max_attempts) {
    throw badRequest('Maximum OTP attempts exceeded. Please request a new one.');
  }

  const isValid = await bcrypt.compare(otp, otpRecord.code_hash);
  if (!isValid) {
    await query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?', [otpRecord.id]);
    throw badRequest('Invalid OTP. Please try again.');
  }

  await query('UPDATE otp_codes SET consumed_at = NOW() WHERE id = ?', [otpRecord.id]);

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await query(
    isPhone ? 'UPDATE users SET password_hash = ? WHERE phone = ?' : 'UPDATE users SET password_hash = ? WHERE email = ?',
    [passwordHash, normalized]
  );

  return { reset: true };
};

/** Change password for authenticated user */
export const changePasswordService = async (userId, { currentPassword, newPassword }) => {
  const user = await queryOne('SELECT id, password_hash FROM users WHERE id = ?', [userId]);
  if (!user) {
    throw unauthorized('User not found');
  }

  if (user.password_hash) {
    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      throw badRequest('Current password is incorrect');
    }
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, userId]);

  return { changed: true };
};

/** Deactivate or soft-delete authenticated user's account and revoke all sessions */
export const deactivateAccountService = async (userId, action = 'deactivate') => {
  if (action === 'delete') {
    await query(
      `UPDATE users SET status = 'deactivated', deleted_at = NOW() WHERE id = ?`,
      [userId]
    );
  } else {
    await query(
      `UPDATE users SET status = 'deactivated' WHERE id = ?`,
      [userId]
    );
  }

  await query('DELETE FROM sessions WHERE user_id = ?', [userId]);
  return { action, status: 'deactivated' };
};
