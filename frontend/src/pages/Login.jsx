import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import '../styles/Login.css';
import BrandLogo from '../components/BrandLogo';
import { sendOtp, googleLogin } from '../api/auth.js';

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
          <BrandLogo prefix="login" />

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
                <button
                  type="button"
                  className="social-button google"
                  onClick={() => handleGoogleLogin()}
                  disabled={isLoading}
                >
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
