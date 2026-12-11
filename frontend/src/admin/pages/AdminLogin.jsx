import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  clearAuthTokens,
  fetchApi,
  getAccessToken,
  saveAuthTokens,
} from '../../api/client.js';
import leafLogo from '../../assets/leaf.png';
import solarBg from '../../assets/admin-solar-bg.jpg';
import '../styles/AdminLogin.css';

const REMEMBER_EMAIL_KEY = 'zbe_admin_remembered_email';

const svg = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

const Icon = {
  trend: (
    <svg {...svg} width={22} height={22}>
      <path d="M3 17l6-6 4 4 7-7" />
      <path d="M14 8h6v6" />
      <path d="M4 20h16" />
    </svg>
  ),
  users: (
    <svg {...svg} width={22} height={22}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5" />
      <path d="M16.5 6.5a2.8 2.8 0 0 1 0 5.3M18.5 14.8c2 .7 3 2.3 3 5.2" />
    </svg>
  ),
  shieldCheck: (
    <svg {...svg}>
      <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  mail: (
    <svg {...svg} width={16} height={16}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  ),
  lock: (
    <svg {...svg} width={16} height={16}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  ),
  eye: (
    <svg {...svg} width={17} height={17}>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  eyeOff: (
    <svg {...svg} width={17} height={17}>
      <path d="M3 3l18 18M10.6 5.1A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.6 8.4 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  ),
  alert: (
    <svg {...svg} width={16} height={16}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5M12 16.5v.01" />
    </svg>
  ),
  arrowRight: (
    <svg {...svg} width={16} height={16}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  arrowLeft: (
    <svg {...svg} width={15} height={15}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  ),
  info: (
    <svg {...svg} width={15} height={15}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 7.5v.01" />
    </svg>
  ),
  close: (
    <svg {...svg} width={18} height={18}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  ),
  caps: (
    <svg {...svg} width={14} height={14}>
      <path d="M12 4 4 12h4.5v5h7v-5H20L12 4Z" />
      <path d="M8.5 20h7" />
    </svg>
  ),
};

function parseActiveAdminSession() {
  try {
    const token = getAccessToken();
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    if (payload?.exp && payload.exp * 1000 <= Date.now()) {
      return null;
    }
    if (!payload?.user?.email || !Array.isArray(payload?.permissions)) {
      return null;
    }
    return {
      email: payload.user.email,
      role: payload.role || 'admin',
    };
  } catch {
    return null;
  }
}

function validateEmail(value) {
  const trimmed = value.trim();
  if (!trimmed) return 'Email address is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Enter a valid email address (e.g., admin@zerobills.com).';
  }
  return '';
}

function validatePassword(value) {
  if (!value) return 'Password is required.';
  return '';
}

export default function AdminLogin() {
  const navigate = useNavigate();
  const helpBtnRef = useRef(null);
  const modalCloseRef = useRef(null);

  const [rememberedEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBER_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });

  const [email, setEmail] = useState(rememberedEmail);
  const [password, setPassword] = useState('');
  const [rememberEmail, setRememberEmail] = useState(() => Boolean(rememberedEmail));
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const [touched, setTouched] = useState({ email: false, password: false });
  const [fieldErrors, setFieldErrors] = useState({ email: '', password: '' });
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [activeSession, setActiveSession] = useState(() => parseActiveAdminSession());

  useEffect(() => {
    if (!helpOpen) return undefined;
    modalCloseRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setHelpOpen(false);
        helpBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [helpOpen]);

  const handleEmailChange = (e) => {
    const next = e.target.value;
    setEmail(next);
    if (serverError) setServerError('');
    if (touched.email) {
      setFieldErrors((prev) => ({ ...prev, email: validateEmail(next) }));
    }
  };

  const handlePasswordChange = (e) => {
    const next = e.target.value;
    setPassword(next);
    if (serverError) setServerError('');
    if (touched.password) {
      setFieldErrors((prev) => ({ ...prev, password: validatePassword(next) }));
    }
  };

  const handleEmailBlur = () => {
    setTouched((prev) => ({ ...prev, email: true }));
    setFieldErrors((prev) => ({ ...prev, email: validateEmail(email) }));
  };

  const handlePasswordBlur = () => {
    setTouched((prev) => ({ ...prev, password: true }));
    setFieldErrors((prev) => ({ ...prev, password: validatePassword(password) }));
  };

  const handlePasswordKey = (e) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handleSwitchAccount = () => {
    clearAuthTokens();
    setActiveSession(null);
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const emailErr = validateEmail(email);
    const passwordErr = validatePassword(password);

    setTouched({ email: true, password: true });
    setFieldErrors({ email: emailErr, password: passwordErr });
    setServerError('');

    if (emailErr || passwordErr) {
      return;
    }

    const normalizedEmail = email.trim();
    setLoading(true);

    try {
      const data = await fetchApi('/auth/admin/login', {
        method: 'POST',
        body: { email: normalizedEmail, password },
      });

      try {
        if (rememberEmail) {
          localStorage.setItem(REMEMBER_EMAIL_KEY, normalizedEmail);
        } else {
          localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
      } catch {
        // Ignore storage write errors
      }

      saveAuthTokens(data.accessToken, data.refreshToken);
      navigate('/admin/dashboard');
    } catch (err) {
      setServerError(err?.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="al-page">
      {/* Left Brand + Solar Landscape Panel */}
      <aside className="al-brand" aria-label="Solar Marketplace Admin Portal Overview">
        <img src={solarBg} alt="" className="al-brand__photo" aria-hidden="true" />
        <div className="al-brand__scrim" aria-hidden="true" />
        <div className="al-brand__grid" aria-hidden="true" />

        <div className="al-brand__inner">
          <div className="al-brand__top">
            <div className="al-logo-badge">
              <img src={leafLogo} alt="Zero Bills Solar Marketplace" className="al-logo-img" />
            </div>
            <div className="al-brand__titles">
              <span className="al-brand__name">
                SOLAR <span className="al-brand__name-accent">MARKETPLACE</span>
              </span>
              <span className="al-brand__subname">Admin Portal</span>
            </div>
          </div>

          <div className="al-brand__body">
            <span className="al-brand__rule" aria-hidden="true" />
            <h2 className="al-brand__headline">
              Powering a <br />
              <span>Greener Tomorrow</span>
            </h2>
            <p className="al-brand__lead">
              Manage users, monitor operations, and streamline the solar marketplace — all in one place.
            </p>

            <div className="al-feature-grid">
              <div className="al-feature-card">
                <span className="al-feature-card__icon">{Icon.trend}</span>
                <span className="al-feature-card__label">
                  Track
                  <br />
                  Performance
                </span>
              </div>
              <div className="al-feature-card">
                <span className="al-feature-card__icon">{Icon.users}</span>
                <span className="al-feature-card__label">
                  Manage
                  <br />
                  Users
                </span>
              </div>
              <div className="al-feature-card">
                <span className="al-feature-card__icon">{Icon.shieldCheck}</span>
                <span className="al-feature-card__label">
                  Ensure
                  <br />
                  Transparency
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Authentication Workspace */}
      <main className="al-main">
        <div className="al-main__arc al-main__arc--tr" aria-hidden="true" />
        <div className="al-main__arc al-main__arc--bl" aria-hidden="true" />

        {/* Mobile/Tablet compact solar banner */}
        <div className="al-mobile-banner">
          <img src={solarBg} alt="" className="al-mobile-banner__photo" aria-hidden="true" />
          <div className="al-mobile-banner__scrim" aria-hidden="true" />
          <div className="al-mobile-banner__content">
            <div className="al-brand__top">
              <div className="al-logo-badge al-logo-badge--sm">
                <img src={leafLogo} alt="Solar Marketplace" className="al-logo-img" />
              </div>
              <div className="al-brand__titles">
                <span className="al-brand__name al-brand__name--sm">
                  SOLAR <span className="al-brand__name-accent">MARKETPLACE</span>
                </span>
                <span className="al-brand__subname">Admin Portal</span>
              </div>
            </div>
            <p className="al-mobile-banner__headline">
              Powering a <span>Greener Tomorrow</span>
            </p>
          </div>
        </div>

        <div className="al-main__top">
          <Link to="/" className="al-back-link">
            {Icon.arrowLeft}
            <span>Back to Portal</span>
          </Link>
        </div>

        <div className="al-main__center">
          <section className="al-card" aria-labelledby="admin-login-heading">
            <header className="al-head">
              <span className="al-head__badge">
                {Icon.shieldCheck}
                <span>Admin Access</span>
              </span>
              <h1 id="admin-login-heading" className="al-title">
                Welcome Back
              </h1>
              <p className="al-sub">
                Sign in to your solar marketplace admin account to continue.
              </p>
            </header>

            {activeSession ? (
              <div className="al-session-box" role="status">
                <div className="al-session-box__head">
                  <span className="al-session-box__icon">{Icon.shieldCheck}</span>
                  <div>
                    <p className="al-session-box__title">Active admin session detected</p>
                    <p className="al-session-box__meta">
                      Signed in as <strong>{activeSession.email}</strong> ({activeSession.role})
                    </p>
                  </div>
                </div>
                <div className="al-session-box__actions">
                  <button
                    type="button"
                    className="al-submit"
                    onClick={() => navigate('/admin/dashboard')}
                  >
                    <span>Continue to Dashboard</span>
                    {Icon.arrowRight}
                  </button>
                  <button
                    type="button"
                    className="al-secondary-btn"
                    onClick={handleSwitchAccount}
                  >
                    Sign in with a different account
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="al-form" noValidate>
                {serverError && (
                  <div className="al-error" role="alert" aria-live="polite">
                    <span className="al-error__icon">{Icon.alert}</span>
                    <span>{serverError}</span>
                  </div>
                )}

                <div className="al-field">
                  <label htmlFor="admin-email" className="al-label">
                    Email Address
                  </label>
                  <div className={`al-input-group ${fieldErrors.email ? 'is-invalid' : ''}`}>
                    <span className="al-input-addon" aria-hidden="true">
                      {Icon.mail}
                    </span>
                    <input
                      id="admin-email"
                      name="email"
                      type="email"
                      inputMode="email"
                      className="al-input"
                      value={email}
                      onChange={handleEmailChange}
                      onBlur={handleEmailBlur}
                      placeholder="Enter your email address"
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'admin-email-err' : undefined}
                      disabled={loading}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p id="admin-email-err" className="al-field-err">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div className="al-field">
                  <div className="al-label-row">
                    <label htmlFor="admin-password" className="al-label">
                      Password
                    </label>
                    <button
                      ref={helpBtnRef}
                      type="button"
                      className="al-text-link"
                      onClick={() => setHelpOpen(true)}
                    >
                      Forgot Password?
                    </button>
                  </div>

                  <div className={`al-input-group ${fieldErrors.password ? 'is-invalid' : ''}`}>
                    <span className="al-input-addon" aria-hidden="true">
                      {Icon.lock}
                    </span>
                    <input
                      id="admin-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      className="al-input al-input--has-eye"
                      value={password}
                      onChange={handlePasswordChange}
                      onBlur={handlePasswordBlur}
                      onKeyDown={handlePasswordKey}
                      onKeyUp={handlePasswordKey}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={
                        [
                          fieldErrors.password ? 'admin-password-err' : '',
                          capsLockOn ? 'admin-capslock-hint' : '',
                        ]
                          .filter(Boolean)
                          .join(' ') || undefined
                      }
                      disabled={loading}
                    />
                    <button
                      type="button"
                      className="al-eye"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      disabled={loading}
                    >
                      {showPassword ? Icon.eyeOff : Icon.eye}
                    </button>
                  </div>

                  {fieldErrors.password && (
                    <p id="admin-password-err" className="al-field-err">
                      {fieldErrors.password}
                    </p>
                  )}

                  {capsLockOn && (
                    <p id="admin-capslock-hint" className="al-caps-hint" role="status">
                      {Icon.caps}
                      <span>Caps Lock is on</span>
                    </p>
                  )}
                </div>

                <div className="al-options">
                  <label className="al-check">
                    <input
                      type="checkbox"
                      checked={rememberEmail}
                      onChange={(e) => setRememberEmail(e.target.checked)}
                      disabled={loading}
                    />
                    <span>Remember me</span>
                  </label>
                </div>

                <button type="submit" className="al-submit" disabled={loading}>
                  {loading ? (
                    <>
                      <span className="al-spinner" aria-hidden="true" />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      {Icon.arrowRight}
                    </>
                  )}
                </button>
              </form>
            )}

            <div className="al-card-divider" aria-hidden="true">
              <span />
              <small>SECURITY</small>
              <span />
            </div>

            <div className="al-card__footer">
              <span className="al-card__footer-icon">{Icon.info}</span>
              <p className="al-note">
                Authorized administrators only. All activity is monitored for security purposes.
              </p>
            </div>
          </section>
        </div>
      </main>

      {/* Support / Access Help Modal */}
      {helpOpen && (
        <div
          className="al-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setHelpOpen(false);
              helpBtnRef.current?.focus();
            }
          }}
        >
          <div
            className="al-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="al-help-title"
          >
            <div className="al-modal__head">
              <div className="al-modal__title-wrap">
                <span className="al-modal__badge">{Icon.shieldCheck}</span>
                <h2 id="al-help-title" className="al-modal__title">
                  Admin Access &amp; Recovery
                </h2>
              </div>
              <button
                ref={modalCloseRef}
                type="button"
                className="al-modal__close"
                aria-label="Close dialog"
                onClick={() => {
                  setHelpOpen(false);
                  helpBtnRef.current?.focus();
                }}
              >
                {Icon.close}
              </button>
            </div>

            <div className="al-modal__body">
              <p className="al-modal__intro">
                For platform security, administrator accounts cannot be self-registered or reset through a public link.
              </p>
              <ul className="al-modal__list">
                <li>
                  <strong>Forgot your password?</strong> Ask a Super Admin to reset your credentials or verify your active status under <em>Admin Users</em>.
                </li>
                <li>
                  <strong>Seeing &ldquo;Invalid credentials&rdquo;?</strong> Confirm you are using your assigned admin email address and check that Caps Lock is off.
                </li>
                <li>
                  <strong>Account suspended or missing role?</strong> A Super Admin must reactivate the account or assign an admin role in <em>Roles &amp; Permissions</em>.
                </li>
              </ul>
            </div>

            <div className="al-modal__foot">
              <button
                type="button"
                className="al-submit al-submit--compact"
                onClick={() => {
                  setHelpOpen(false);
                  helpBtnRef.current?.focus();
                }}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
