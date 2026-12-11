import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/SelectRole.css';
import leafLogo from '../assets/leaf.png';
import { selectRole } from '../api/auth.js';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function SelectRole() {
  const navigate = useNavigate();
  const { setAuthUser } = useAuth();
  const [selectedRole, setSelectedRole] = useState('customer');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = async () => {
    setIsLoading(true);
    setError('');

    try {
      const data = await selectRole(selectedRole);
      
      // Set auth context
      setAuthUser(data.user, data.activeRole);
      
      // Keep localStorage in sync for other pages
      localStorage.setItem('selectedRole', selectedRole);
      localStorage.setItem('userType', selectedRole);
      localStorage.setItem('phoneNumber', data.user.phone);
      
      // Navigate based on nextStep
      if (data.nextStep === 'create_profile') {
        navigate('/profile');
      } else if (data.nextStep === 'vendor_onboarding') {
        navigate('/vendor-role');
      } else if (data.nextStep === 'dashboard') {
        if (selectedRole === 'customer') {
          navigate('/customer-dashboard');
        } else {
          navigate('/vendor-dashboard');
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to select role');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="role-container">
      {/* Left Side - Image */}
      <div className="role-left">
        <img 
          src="/login-images/1.jpg" 
          alt="Renewable Energy" 
          className="role-image"
        />
      </div>

      {/* Right Side - Form */}
      <div className="role-right">
        <div className="role-form-wrapper">
          {/* Logo Section */}
          <div className="role-logo-section">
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
            <h1 className="role-brand-name">
              ZERO <span className="brand-bills">BILLS</span>
            </h1>
            <p className="role-brand-tagline">Save Your Cash For a Better Future</p>
          </div>

          {/* Form Section */}
          <div className="role-form-content">
            <h2 className="role-title">Join As</h2>
            <p className="role-subtitle">Choose how you want to use the zero bill energy.</p>

            {/* Role Options */}
            <div className="role-options">
              {/* Customer / Requester */}
              <div 
                className={`role-card ${selectedRole === 'customer' ? 'active' : ''}`}
                onClick={() => setSelectedRole('customer')}
              >
                <div className="role-card-content">
                  <div className="role-icon customer-icon">
                    <i className="fa-solid fa-house"></i>
                  </div>
                  <div className="role-info">
                    <h3 className="role-card-title">Customer / Requester</h3>
                    <p className="role-card-desc">Post solar projects, specify your capacity, and receive bids from verified vendors.</p>
                  </div>
                </div>
                <div className="role-radio">
                  <div className={`radio-circle ${selectedRole === 'customer' ? 'active' : ''}`}></div>
                </div>
              </div>

              {/* Vendor / Bidder */}
              <div 
                className={`role-card ${selectedRole === 'vendor' ? 'active' : ''}`}
                onClick={() => setSelectedRole('vendor')}
              >
                <div className="role-card-content">
                  <div className="role-icon vendor-icon">
                    <i className="fa-solid fa-building"></i>
                  </div>
                  <div className="role-info">
                    <h3 className="role-card-title">Vendor / Bidder</h3>
                    <p className="role-card-desc">List your services, search local solar projects, and place competitive bids.</p>
                  </div>
                </div>
                <div className="role-radio">
                  <div className={`radio-circle ${selectedRole === 'vendor' ? 'active' : ''}`}></div>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="error-message" style={{
                color: '#e74c3c',
                backgroundColor: '#fdecea',
                padding: '12px 16px',
                borderRadius: '8px',
                marginBottom: '16px',
                fontSize: '14px',
                border: '1px solid #f5c6cb'
              }}>
                <i className="fa-solid fa-exclamation-circle" style={{marginRight: '8px'}}></i>
                {error}
              </div>
            )}

            {/* Continue Button */}
            <button 
              className="continue-button"
              onClick={handleContinue}
              disabled={isLoading}
            >
              {isLoading ? 'Setting up...' : `Continue ${!isLoading ? '→' : ''}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
