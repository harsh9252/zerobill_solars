import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/Login.css';
import leafLogo from '../assets/leaf.png';
import { sendOtp } from '../api/auth.js';

export default function Login() {
  const navigate = useNavigate();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [touched, setTouched] = useState(false);

  const validatePhoneNumber = (number) => {
    if (!number.trim()) {
      return 'Phone number is required';
    }
    if (number.length !== 10) {
      return 'Phone number must be 10 digits';
    }
    if (!/^\d+$/.test(number)) {
      return 'Phone number must contain only digits';
    }
    if (!/^[6-9]\d{9}$/.test(number)) {
      return 'Please enter a valid Indian mobile number';
    }
    return '';
  };

  const handleContinue = async () => {
    const validationError = validatePhoneNumber(phoneNumber);
    if (validationError) {
      setError(validationError);
      setTouched(true);
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await sendOtp(phoneNumber);
      localStorage.setItem('phoneNumber', phoneNumber);
      navigate('/otp');
    } catch (err) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhoneChange = (e) => {
    const value = e.target.value.replace(/\D/g, '');
    setPhoneNumber(value);
    
    if (touched) {
      const validationError = validatePhoneNumber(value);
      setError(validationError);
    }
  };

  const handlePhoneBlur = () => {
    setTouched(true);
    const validationError = validatePhoneNumber(phoneNumber);
    setError(validationError);
  };

  return (
    <div className="login-container">
      {/* Left Side - Image Section */}
      <div className="login-left">
        <img 
          src="/login-images/1.jpg" 
          alt="Renewable Energy" 
          className="login-image"
        />
      </div>

      {/* Right Side - Form Section */}
      <div className="login-right">
        <div className="login-form-wrapper">
          {/* Logo Section */}
          <div className="login-logo-section">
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
            <h1 className="login-brand-name">
              ZERO <span className="brand-bills">BILLS</span>
            </h1>
            <p className="login-brand-tagline">Save Your Cash For a Better Future</p>
          </div>

          {/* Form Section */}
          <div className="login-form-content">
            <h2 className="login-title">Login/Sign Up</h2>
            <p className="login-subtitle">Enter your mobile number to login/sign up</p>

            {/* Phone Number Input */}
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <div className={`phone-input-wrapper ${error ? 'error' : ''}`}>
                <i className="fa-solid fa-phone phone-icon-fa"></i>
                <input
                  type="text"
                  placeholder="Mobile number"
                  value={phoneNumber}
                  onChange={handlePhoneChange}
                  onBlur={handlePhoneBlur}
                  maxLength="10"
                  className="phone-input"
                />
              </div>
              {error && <span className="error-message">{error}</span>}
            </div>

            {/* Continue Button */}
            <button 
              className="continue-button"
              onClick={handleContinue}
              disabled={isLoading}
            >
              {isLoading ? 'Sending...' : `Continue ${!isLoading ? '→' : ''}`}
            </button>

            {/* Social Login Section */}
            <div className="social-login-section">
              <div className="or-divider-wrapper">
                <div className="divider-line"></div>
                <p className="or-divider">or sign in with</p>
                <div className="divider-line"></div>
              </div>
              <div className="social-buttons">
                <button className="social-button google">
                  <i className="fa-brands fa-google"></i>
                </button>
                <button className="social-button apple">
                  <i className="fa-brands fa-apple"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
