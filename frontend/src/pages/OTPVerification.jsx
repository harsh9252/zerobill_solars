import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import '../styles/OTPVerification.css';
import BrandLogo from '../components/BrandLogo';
import { verifyOtp, sendOtp } from '../api/auth.js';

export default function OTPVerification() {
  const navigate = useNavigate();
  const location = useLocation();
  const otpChannel = localStorage.getItem('otpChannel') || 'phone';
  const phoneNumber = localStorage.getItem('phoneNumber') || '';
  const loginEmail = localStorage.getItem('loginEmail') || '';
  const registerEmail = localStorage.getItem('registerEmail') || '';
  
  const [otp, setOtp] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Countdown for resend button
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleOtpChange = (index, value) => {
    const digitValue = value.replace(/\D/g, '');
    
    if (digitValue.length <= 1) {
      const newOtp = [...otp];
      newOtp[index] = digitValue;
      setOtp(newOtp);
      setError('');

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
    
    setIsLoading(true);
    setError('');

    try {
      if (otpChannel === 'email') {
        await verifyOtp({ email: loginEmail, otp: otpValue });
      } else {
        await verifyOtp({
          phone: phoneNumber,
          otp: otpValue,
          ...(registerEmail ? { registerEmail } : {}),
        });
      }
      navigate('/role');
    } catch (err) {
      setError(err.message || 'Invalid OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setResendCooldown(30);
    
    try {
      if (otpChannel === 'email') {
        await sendOtp({ email: loginEmail });
      } else {
        await sendOtp({ phone: phoneNumber });
      }
    } catch (err) {
      setError(err.message || 'Failed to resend OTP');
      setResendCooldown(0);
    }
  };

  const handleEditNumber = () => {
    navigate('/');
  };

  const formattedTarget = otpChannel === 'email' ? loginEmail : `+91-${phoneNumber}`;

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
          <BrandLogo prefix="otp" />

          {/* Form Section */}
          <div className="otp-form-content">
            <h2 className="otp-title">
              {otpChannel === 'email' ? 'Verify your Email' : 'Verify your Number'}
            </h2>
            <p className="otp-subtitle">
              Enter the OTP sent to <span className="phone-number">{formattedTarget}</span>
              <button className="edit-btn" onClick={handleEditNumber} title="Edit">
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

            {/* Continue Button */}
            <button 
              className="continue-button"
              onClick={handleContinue}
              disabled={isLoading}
            >
              {isLoading ? 'Verifying...' : `Continue ${!isLoading ? '→' : ''}`}
            </button>

            {/* Resend OTP Section */}
            <div className="resend-section">
              <p className="resend-text">Didn't receive code? 
                <button 
                  className="resend-btn" 
                  onClick={handleResendOtp}
                  disabled={resendCooldown > 0}
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
