import React, { useState } from 'react';
import '../styles/SelectRole.css';
import leafLogo from '../assets/leaf.png';
import { userApi } from '../services/api';

export default function SelectRole({ onNext, onBack, phoneNumber }) {
  const [selectedRole, setSelectedRole] = useState('customer');

  const handleContinue = async () => {
    try {
      await userApi.updateRole(selectedRole);
    } catch (err) {
      console.error('Role update error:', err);
    } finally {
      if (onNext) {
        onNext(selectedRole);
      }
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

            {/* Continue Button */}
            <button 
              className="continue-button"
              onClick={handleContinue}
            >
              Continue <span className="arrow">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
