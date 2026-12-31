import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import { useAuth } from '../contexts/AuthContext.jsx';
import '../styles/Login.css';
import BrandLogo from '../components/BrandLogo';
import Spinner from '../components/Spinner.jsx';
import {
  sendOtp,
  googleLogin,
  registerUser,
  loginWithPassword,
  forgotPassword,
  resetPassword,
} from '../api/auth.js';

export default function Login() {
  const navigate = useNavigate();
  const { user, activeRole, isLoading: authLoading } = useAuth();

  useEffect(() => {
    if (authLoading || !user || !activeRole) return;
    if (activeRole === 'customer') {
      navigate('/customer-dashboard', { replace: true });
    } else if (activeRole === 'vendor') {
      navigate('/vendor-dashboard', { replace: true });
    } else if (activeRole.includes('admin')) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [authLoading, user, activeRole, navigate]);
  // 'login' | 'register' | 'otp-login' | 'forgot'
  const [view, setView] = useState('login');
  const [identifier, setIdentifier] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const validatePhone = (num) => {
    if (!num.trim()) return 'Phone number is required';
    if (!/^[6-9]\d{9}$/.test(num.trim())) return 'Please enter a valid 10-digit Indian mobile number';
    return '';
  };

  const validateEmail = (val) => {
    if (!val.trim()) return 'Email address is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())) return 'Please enter a valid email address';
    return '';
  };

  const switchView = (nextView) => {
    setView(nextView);
    setError('');
    setSuccessMsg('');
    setResetOtpSent(false);
    setOtp('');
    setNewPassword('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) return setError('Email or mobile number is required');
    if (!password) return setError('Password is required');

    setIsLoading(true);
    setError('');
    try {
      await loginWithPassword({ identifier: identifier.trim(), password });
      navigate('/role');
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const phoneErr = validatePhone(phoneNumber);
    if (phoneErr) return setError(phoneErr);
    const emailErr = validateEmail(email);
    if (emailErr) return setError(emailErr);
    if (password.length < 6) return setError('Password must be at least 6 characters');

    setIsLoading(true);
    setError('');
    try {
      const cleanEmail = email.trim().toLowerCase();
      await registerUser({ phone: phoneNumber.trim(), email: cleanEmail, password });
      localStorage.setItem('otpChannel', 'phone');
      localStorage.setItem('phoneNumber', phoneNumber.trim());
      localStorage.setItem('registerEmail', cleanEmail);
      localStorage.removeItem('loginEmail');
      navigate('/otp');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpLoginSubmit = async (e) => {
    e.preventDefault();
    const trimmed = identifier.trim();
    const isPhone = /^[6-9]\d{9}$/.test(trimmed);
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    if (!isPhone && !isEmail) {
      return setError('Enter a valid 10-digit mobile number or email address');
    }

    setIsLoading(true);
    setError('');
    try {
      if (isPhone) {
        await sendOtp({ phone: trimmed });
        localStorage.setItem('otpChannel', 'phone');
        localStorage.setItem('phoneNumber', trimmed);
        localStorage.removeItem('loginEmail');
      } else {
        const cleanEmail = trimmed.toLowerCase();
        await sendOtp({ email: cleanEmail });
        localStorage.setItem('otpChannel', 'email');
        localStorage.setItem('loginEmail', cleanEmail);
        localStorage.removeItem('phoneNumber');
      }
      localStorage.removeItem('registerEmail');
      navigate('/otp');
    } catch (err) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) return setError('Email or mobile number is required');

    setIsLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      if (!resetOtpSent) {
        await forgotPassword(identifier.trim());
        setResetOtpSent(true);
        setSuccessMsg('OTP sent to your registered mobile/email.');
      } else {
        if (!/^\d+$/.test(otp.trim())) {
          setIsLoading(false);
          return setError('Please enter the numeric OTP');
        }
        if (newPassword.length < 6) {
          setIsLoading(false);
          return setError('New password must be at least 6 characters');
        }
        await resetPassword({
          identifier: identifier.trim(),
          otp: otp.trim(),
          newPassword,
        });
        setSuccessMsg('Password reset successful! You can now login.');
        setTimeout(() => switchView('login'), 1200);
      }
    } catch (err) {
      setError(err.message || 'Failed to process request');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setIsLoading(true);
      setError('');
      try {
        await googleLogin(tokenResponse.access_token);
        navigate('/role');
      } catch (err) {
        setError(err.message || 'Google login failed');
      } finally {
        setIsLoading(false);
      }
    },
    onError: () => {
      setError('Google sign-in was cancelled or failed');
    },
  });

  if (authLoading || (user && activeRole)) {
    return <Spinner fullScreen label="Loading..." />;
  }

  return (
    <div className="login-container">
      <div className="login-left">
        <img src="/login-images/1.jpg" alt="Renewable Energy" className="login-image" />
      </div>

      <div className="login-right">
        <div className="login-form-wrapper">
          <BrandLogo prefix="login" />

          <div className="login-form-content">
            <h2 className="login-title">
              {view === 'register'
                ? 'Create Account'
                : view === 'forgot'
                  ? 'Reset Password'
                  : view === 'otp-login'
                    ? 'Login with OTP'
                    : 'Welcome Back'}
            </h2>
            <p className="login-subtitle">
              {view === 'register'
                ? 'Register using your mobile number and email address'
                : view === 'forgot'
                  ? 'Verify OTP to reset your password'
                  : view === 'otp-login'
                    ? 'Enter your mobile number or email for OTP'
                    : 'Login using your registered email or mobile number'}
            </p>

            {/* Login / Register Tabs */}
            {(view === 'login' || view === 'register') && (
              <div className="auth-mode-tabs">
                <button
                  type="button"
                  className={`auth-mode-tab ${view === 'login' ? 'active' : ''}`}
                  onClick={() => switchView('login')}
                >
                  Login
                </button>
                <button
                  type="button"
                  className={`auth-mode-tab ${view === 'register' ? 'active' : ''}`}
                  onClick={() => switchView('register')}
                >
                  Register
                </button>
              </div>
            )}

            {/* LOGIN FORM */}
            {view === 'login' && (
              <form onSubmit={handleLoginSubmit}>
                <div className="form-group">
                  <label className="form-label">Email or Mobile Number</label>
                  <div className={`phone-input-wrapper ${error ? 'error' : ''}`}>
                    <i className="fa-solid fa-user phone-icon-fa"></i>
                    <input
                      type="text"
                      placeholder="Enter email or 10-digit mobile"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="phone-input"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className={`phone-input-wrapper ${error ? 'error' : ''}`}>
                    <i className="fa-solid fa-lock phone-icon-fa"></i>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="phone-input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', padding: '0 12px 0 4px' }}
                    >
                      <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '13px' }}>
                  <button
                    type="button"
                    onClick={() => switchView('otp-login')}
                    style={{ background: 'none', border: 'none', color: '#047857', cursor: 'pointer', padding: 0, fontWeight: 700 }}
                  >
                    Login with OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => switchView('forgot')}
                    style={{ background: 'none', border: 'none', color: '#047857', cursor: 'pointer', padding: 0, fontWeight: 700 }}
                  >
                    Forgot Password?
                  </button>
                </div>

                {error && <span className="error-message">{error}</span>}

                <button type="submit" className="continue-button" disabled={isLoading}>
                  {isLoading ? 'Logging in...' : 'Login →'}
                </button>
              </form>
            )}

            {/* REGISTER FORM */}
            {view === 'register' && (
              <form onSubmit={handleRegisterSubmit} autoComplete="off">
                <div className="form-group">
                  <label className="form-label">Mobile Number</label>
                  <div className="phone-input-wrapper">
                    <i className="fa-solid fa-phone phone-icon-fa"></i>
                    <input
                      type="text"
                      placeholder="10-digit mobile number"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                      maxLength="10"
                      className="phone-input"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <div className="phone-input-wrapper">
                    <i className="fa-solid fa-envelope phone-icon-fa"></i>
                    <input
                      type="email"
                      placeholder="Email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="phone-input"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div className="phone-input-wrapper">
                    <i className="fa-solid fa-lock phone-icon-fa"></i>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Create password (min 6 chars)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      className="phone-input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', padding: '0 12px 0 4px' }}
                    >
                      <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                    </button>
                  </div>
                </div>

                {error && <span className="error-message">{error}</span>}

                <button type="submit" className="continue-button" disabled={isLoading}>
                  {isLoading ? 'Sending OTP...' : 'Register & Verify OTP →'}
                </button>
              </form>
            )}

            {/* OTP LOGIN FORM */}
            {view === 'otp-login' && (
              <form onSubmit={handleOtpLoginSubmit}>
                <div className="form-group">
                  <label className="form-label">Mobile Number or Email</label>
                  <div className="phone-input-wrapper">
                    <i className="fa-solid fa-key phone-icon-fa"></i>
                    <input
                      type="text"
                      placeholder="Enter mobile number or email"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="phone-input"
                    />
                  </div>
                </div>

                {error && <span className="error-message">{error}</span>}

                <button type="submit" className="continue-button" disabled={isLoading}>
                  {isLoading ? 'Sending OTP...' : 'Send OTP →'}
                </button>

                <button
                  type="button"
                  onClick={() => switchView('login')}
                  className="back-to-login-btn"
                >
                  ← Back to Password Login
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD FORM */}
            {view === 'forgot' && (
              <form onSubmit={handleForgotSubmit}>
                <div className="form-group">
                  <label className="form-label">Registered Email or Mobile Number</label>
                  <div className="phone-input-wrapper">
                    <i className="fa-solid fa-user phone-icon-fa"></i>
                    <input
                      type="text"
                      placeholder="Enter email or 10-digit mobile"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      disabled={resetOtpSent}
                      className="phone-input"
                    />
                  </div>
                </div>

                {resetOtpSent && (
                  <>
                    <div className="form-group">
                      <label className="form-label">OTP Code</label>
                      <div className="phone-input-wrapper">
                        <i className="fa-solid fa-shield-halved phone-icon-fa"></i>
                        <input
                          type="text"
                          placeholder="Enter OTP"
                          value={otp}
                          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                          className="phone-input"
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">New Password</label>
                      <div className="phone-input-wrapper">
                        <i className="fa-solid fa-lock phone-icon-fa"></i>
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          placeholder="New password (min 6 chars)"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="phone-input"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((prev) => !prev)}
                          aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                          style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', padding: '0 12px 0 4px' }}
                        >
                          <i className={`fa-solid ${showNewPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {error && <span className="error-message">{error}</span>}
                {successMsg && <span style={{ color: '#047857', fontSize: '13px', display: 'block', marginBottom: '10px' }}>{successMsg}</span>}

                <button type="submit" className="continue-button" disabled={isLoading}>
                  {isLoading ? 'Please wait...' : resetOtpSent ? 'Reset Password →' : 'Send Reset OTP →'}
                </button>

                <button
                  type="button"
                  onClick={() => switchView('login')}
                  className="back-to-login-btn"
                >
                  ← Back to Login
                </button>
              </form>
            )}

            {/* Social Login Section */}
            <div className="social-login-section">
              <div className="or-divider-wrapper">
                <div className="divider-line"></div>
                <p className="or-divider">or sign in with</p>
                <div className="divider-line"></div>
              </div>
              <div className="social-buttons">
                <button
                  type="button"
                  className="social-button google"
                  onClick={() => handleGoogleLogin()}
                  disabled={isLoading}
                >
                  <i className="fa-brands fa-google"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
