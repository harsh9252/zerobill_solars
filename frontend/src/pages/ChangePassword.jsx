import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/Login.css';
import BrandLogo from '../components/BrandLogo';
import { changePassword } from '../api/auth.js';

export default function ChangePassword() {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!currentPassword) return setError('Current password is required');
    if (newPassword.length < 6) return setError('New password must be at least 6 characters');
    if (newPassword !== confirmPassword) return setError('New passwords do not match');

    setIsLoading(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setSuccessMsg('Password changed successfully! Redirecting to dashboard...');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        navigate('/dashboard', { replace: true });
      }, 1200);
    } catch (err) {
      setError(err.message || 'Failed to change password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-left">
        <img src="/login-images/1.jpg" alt="Renewable Energy" className="login-image" />
      </div>

      <div className="login-right">
        <div className="login-form-wrapper">
          <BrandLogo prefix="login" />

          <div className="login-form-content">
            <h2 className="login-title">Change Password</h2>
            <p className="login-subtitle">Update your account password</p>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Current Password</label>
                <div className="phone-input-wrapper">
                  <i className="fa-solid fa-lock phone-icon-fa"></i>
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    placeholder="Enter current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="phone-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((prev) => !prev)}
                    aria-label={showCurrent ? 'Hide password' : 'Show password'}
                    style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', padding: '0 12px 0 4px' }}
                  >
                    <i className={`fa-solid ${showCurrent ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">New Password</label>
                <div className="phone-input-wrapper">
                  <i className="fa-solid fa-key phone-icon-fa"></i>
                  <input
                    type={showNew ? 'text' : 'password'}
                    placeholder="New password (min 6 chars)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="phone-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((prev) => !prev)}
                    aria-label={showNew ? 'Hide password' : 'Show password'}
                    style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', padding: '0 12px 0 4px' }}
                  >
                    <i className={`fa-solid ${showNew ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <div className="phone-input-wrapper">
                  <i className="fa-solid fa-key phone-icon-fa"></i>
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="phone-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', padding: '0 12px 0 4px' }}
                  >
                    <i className={`fa-solid ${showConfirm ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>

              {error && <span className="error-message">{error}</span>}
              {successMsg && (
                <span style={{ color: '#047857', fontSize: '13px', display: 'block', marginBottom: '10px' }}>
                  {successMsg}
                </span>
              )}

              <button type="submit" className="continue-button" disabled={isLoading}>
                {isLoading ? 'Updating...' : 'Update Password →'}
              </button>

              <button
                type="button"
                onClick={() => navigate(-1)}
                style={{ width: '100%', marginTop: '10px', background: 'none', border: 'none', color: '#4b5563', cursor: 'pointer', fontSize: '13px' }}
              >
                ← Go Back
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
