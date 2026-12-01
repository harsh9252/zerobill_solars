import React, { useState } from 'react';
import '../styles/OTPVerification.css';
import leafLogo from '../assets/leaf.png';
import { authApi } from '../services/api';

export default function OTPVerification({ onBack, phoneNumber, onNext }) {
  const [otp, setOtp] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resendStatus, setResendStatus] = useState('');

  // Format phone number with country code
  const formattedPhoneNumber = `+91-${phoneNumber}`;

  const handleOtpChange = (index, value) => {
    // Only allow digits
    const digitValue = value.replace(/\D/g, '');

    if (digitValue.length <= 1) {
      const newOtp = [...otp];
      newOtp[index] = digitValue;
      setOtp(newOtp);
      setError('');

      // Auto-focus next input
      if (digitValue && index < 3) {
        const nextInput = document.getElementById(`otp-${index + 1}`);
        if (nextInput) {
          nextInput.focus();
        }
      }
    }
  };

  const handleBackspace = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      if (prevInput) {
        prevInput.focus();
      }
    }
  };

  const handleContinue = async () => {
    const otpValue = otp.join('');
    if (otpValue.length !== 4) {
      setError('Please enter all 4 digits');
      return;
    }

    try {
      setIsLoading(true);
      setError('');

      const currentPhone = phoneNumber || localStorage.getItem('phoneNumber');
      const response = await authApi.verifyOtp(currentPhone, null, otpValue);

      console.log('OTP verification successful:', response);

      if (response.data && response.data.token) {
        localStorage.setItem('auth_token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        if (response.data.user.role) {
          localStorage.setItem('selectedRole', response.data.user.role);
          localStorage.setItem('userType', response.data.user.role);
        }
        if (response.data.user.profile_type) {
          localStorage.setItem('selectedProfileType', response.data.user.profile_type);
        }
      }

      if (onNext) {
        onNext(response.data);
      }
    } catch (err) {
      console.error('OTP verification error:', err);
      setError(err.message || 'Invalid or expired OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      setOtp(['', '', '', '']);
      setError('');
      setResendStatus('Sending OTP...');
      const currentPhone = phoneNumber || localStorage.getItem('phoneNumber');
      await authApi.requestOtp(currentPhone);
      setResendStatus('OTP resent successfully!');
      setTimeout(() => setResendStatus(''), 4000);
    } catch (err) {
      setError(err.message || 'Failed to resend OTP.');
      setResendStatus('');
    }
  };

  const handleEditNumber = () => {
    // Handle edit number logic - go back to login
    console.log('Editing phone number');
    if (onBack) {
      onBack();
    }
  };

  return (
    <div className="otp-container">
      {/* Left Side - Image */}
      <div className="otp-left">
        <img
          src="/login-images/1.jpg"
          alt="Renewable Energy"
          className="otp-image"
        />
      </div>

      {/* Right Side - Form */}
      <div className="otp-right">
        <div className="otp-form-wrapper">
          {/* Logo Section */}
          <div className="otp-logo-section">
            <div className="logo-rings">
              <div className="ring ring-1"></div>
              <div className="ring ring-2"></div>
              <div className="ring ring-3"></div>
              <img
                src={leafLogo}
                alt="ZeroBills Leaf"
                className="login-logo"
              />
            </div>
            <h1 className="otp-brand-name">
              ZERO <span className="brand-bills">BILLS</span>
            </h1>
            <p className="otp-brand-tagline">Save Your Cash For a Better Future</p>
          </div>

          {/* Form Section */}
          <div className="otp-form-content">
            <h2 className="otp-title">Verify your Number</h2>
            <p className="otp-subtitle">
              Enter the OTP sent to <span className="phone-number">{formattedPhoneNumber}</span>
              <button className="edit-btn" onClick={handleEditNumber} title="Edit phone number">
                <i className="fa-solid fa-pen"></i>
              </button>
            </p>

            {/* OTP Input Fields */}
            <div className="otp-inputs">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-${index}`}
                  type="text"
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleBackspace(index, e)}
                  maxLength="1"
                  className={`otp-input ${error ? 'error' : ''}`}
                  placeholder="0"
                />
              ))}
            </div>

            {error && <span className="error-message">{error}</span>}
            {resendStatus && <span style={{ color: '#059669', fontSize: '14px', marginBottom: '10px', display: 'block' }}>{resendStatus}</span>}

            {/* Continue Button */}
            <button
              className="continue-button"
              onClick={handleContinue}
              disabled={isLoading}
            >
              {isLoading ? 'Verifying...' : (
                <>
                  Continue <span className="arrow">→</span>
                </>
              )}
            </button>


            {/* Resend OTP Section */}
            <div className="resend-section">
              <p className="resend-text">Didn't receive code?
                <button className="resend-btn" onClick={handleResendOtp}>
                  Resend OTP
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
