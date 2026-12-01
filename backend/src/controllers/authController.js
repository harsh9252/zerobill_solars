import UserModel from '../models/userModel.js';
import SessionModel from '../models/sessionModel.js';
import OtpModel from '../models/otpModel.js';
import { AuthView } from '../views/authView.js';
import { hashPassword, comparePassword, generateToken } from '../utils/authHelper.js';
import { sendTwilioSms } from '../utils/twilioService.js';

class AuthController {
  // Register with Email & Password
  static async register(req, res) {
    try {
      const { email, phoneNumber, password, role = 'customer', profileType = 'individual', fullName } = req.body;

      if (!email && !phoneNumber) {
        return AuthView.error(res, 'Either email or phone number is required.', null, 400);
      }
      if (!password || password.length < 6) {
        return AuthView.error(res, 'Password must be at least 6 characters long.', null, 400);
      }

      // Check if user already exists
      if (email) {
        const existingEmail = await UserModel.findByEmail(email);
        if (existingEmail) {
          return AuthView.error(res, 'User with this email already exists.', null, 409);
        }
      }

      if (phoneNumber) {
        const existingPhone = await UserModel.findByPhone(phoneNumber);
        if (existingPhone) {
          return AuthView.error(res, 'User with this phone number already exists.', null, 409);
        }
      }

      const passwordHash = await hashPassword(password);
      const userId = await UserModel.create({
        email,
        phoneNumber,
        passwordHash,
        role,
        profileType
      });

      if (fullName) {
        await UserModel.updateProfile(userId, { full_name: fullName });
      }

      const user = await UserModel.findById(userId);
      const token = generateToken({ id: user.id, role: user.role });

      // Save session
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await SessionModel.createSession(user.id, token, req.ip, req.headers['user-agent'], expiresAt);

      return AuthView.authSuccess(res, 'Registration successful.', user, token, 201);
    } catch (error) {
      console.error('Registration error:', error);
      return AuthView.error(res, 'Internal server error during registration.', error.message, 500);
    }
  }

  // Password Login (Phone or Email)
  static async login(req, res) {
    try {
      const { identifier, password } = req.body; // identifier can be email or phone

      if (!identifier || !password) {
        return AuthView.error(res, 'Email/Phone and password are required.', null, 400);
      }

      const user = await UserModel.findForAuth(identifier);
      if (!user) {
        return AuthView.error(res, 'Invalid credentials.', null, 401);
      }

      if (!user.password_hash) {
        return AuthView.error(res, 'Account does not have a password set. Please login using OTP.', null, 400);
      }

      const isMatch = await comparePassword(password, user.password_hash);
      if (!isMatch) {
        return AuthView.error(res, 'Invalid credentials.', null, 401);
      }

      if (user.status !== 'active') {
        return AuthView.error(res, 'Account is inactive or suspended.', null, 403);
      }

      const token = generateToken({ id: user.id, role: user.role });
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await SessionModel.createSession(user.id, token, req.ip, req.headers['user-agent'], expiresAt);

      return AuthView.authSuccess(res, 'Login successful.', user, token, 200);
    } catch (error) {
      console.error('Login error:', error);
      return AuthView.error(res, 'Internal server error during login.', error.message, 500);
    }
  }

  // Request OTP for Phone or Email Login / Signup
  static async requestOtp(req, res) {
    try {
      const { phoneNumber, email, purpose = 'login' } = req.body;

      if (!phoneNumber && !email) {
        return AuthView.error(res, 'Phone number or email is required.', null, 400);
      }

      // Generate 4 digit random OTP
      const otpCode = Math.floor(1000 + Math.random() * 9000).toString();

      await OtpModel.createOtp(phoneNumber, email, otpCode, purpose, 10);

      console.log(`[OTP DISPATCH] Destination: ${phoneNumber || email} | OTP: ${otpCode}`);

      // Send real SMS via Twilio if phone number is provided
      let smsResult = null;
      if (phoneNumber) {
        const smsMessage = `Your ZeroBills verification code is: ${otpCode}. Valid for 10 minutes. Please do not share it with anyone.`;
        smsResult = await sendTwilioSms(phoneNumber, smsMessage);
      }

      return AuthView.success(res, 'OTP sent successfully.', {
        expiresInMinutes: 10,
        smsDispatched: smsResult ? smsResult.success : false,
        ...(process.env.NODE_ENV !== 'production' && { devOtp: otpCode })
      });
    } catch (error) {
      console.error('Request OTP error:', error);
      return AuthView.error(res, 'Failed to generate OTP.', error.message, 500);
    }
  }

  // Verify OTP and Authenticate / Auto-register
  static async verifyOtp(req, res) {
    try {
      const { phoneNumber, email, otpCode, role = 'customer', profileType = 'individual' } = req.body;

      if ((!phoneNumber && !email) || !otpCode) {
        return AuthView.error(res, 'Contact identifier and OTP code are required.', null, 400);
      }

      const record = await OtpModel.verifyOtp(phoneNumber, email, otpCode, 'login');
      if (!record) {
        return AuthView.error(res, 'Invalid or expired OTP.', null, 400);
      }

      // Check if user already exists, or create new user
      let user = phoneNumber 
        ? await UserModel.findByPhone(phoneNumber)
        : await UserModel.findByEmail(email);

      let isNewUser = false;
      if (!user) {
        isNewUser = true;
        const newUserId = await UserModel.create({
          phoneNumber,
          email,
          role,
          profileType
        });
        user = await UserModel.findById(newUserId);
      }

      const token = generateToken({ id: user.id, role: user.role });
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await SessionModel.createSession(user.id, token, req.ip, req.headers['user-agent'], expiresAt);

      // Check if user has already completed onboarding details
      const isProfileCompleted = Boolean(user.full_name || user.company_name);

      return AuthView.success(res, isNewUser ? 'User registered and authenticated.' : 'Authentication successful.', {
        token,
        isNewUser,
        isProfileCompleted,
        user: {
          id: user.id,
          phone_number: user.phone_number,
          email: user.email,
          role: user.role,
          profile_type: user.profile_type,
          full_name: user.full_name || null,
          company_name: user.company_name || null,
          contact_person: user.contact_person || null,
          address: user.address || null,
          city: user.city || null,
          state: user.state || null,
          pincode: user.pincode || null,
          gst_number: user.gst_number || null,
          pan_number: user.pan_number || null,
          avatar_url: user.avatar_url || null
        }
      });
    } catch (error) {
      console.error('Verify OTP error:', error);
      return AuthView.error(res, 'OTP verification failed.', error.message, 500);
    }
  }

  // Get Current Authenticated User Profile
  static async getMe(req, res) {
    return AuthView.success(res, 'Profile retrieved successfully.', { user: req.user });
  }

  // Logout (Invalidate current session)
  static async logout(req, res) {
    try {
      if (req.token) {
        await SessionModel.deleteSession(req.token);
      }
      return AuthView.success(res, 'Successfully logged out.');
    } catch (error) {
      return AuthView.error(res, 'Logout failed.', error.message, 500);
    }
  }
}

export default AuthController;
