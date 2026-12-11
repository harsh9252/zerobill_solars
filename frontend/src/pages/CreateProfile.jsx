import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/CreateProfile.css';
import leafLogo from '../assets/leaf.png';
import { setProfileType } from '../api/customer.js';

export default function CreateProfile({ onNext, onBack, phoneNumber }) {
  const [selectedProfile, setSelectedProfile] = useState('individual');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleContinue = async () => {
    try {
      setLoading(true);
      setError('');
      await setProfileType(selectedProfile);
      if (onNext) {
        onNext(selectedProfile);
      }
    } catch (err) {
      setError(err.message || 'Failed to set profile type');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-container">
      {/* Left Side - Image */}
      <div className="profile-left">
        <img 
          src="/login-images/1.jpg" 
          alt="Renewable Energy" 
          className="profile-image"
        />
      </div>

      {/* Right Side - Form */}
      <div className="profile-right">
        <div className="profile-form-wrapper">
          {/* Logo Section */}
          <div className="profile-logo-section">
            <div className="logo-rings">
              <div className="ring ring-1"></div>
              <div className="ring ring-2"></div>
              <div className="ring ring-3"></div>
              <img 
                src={leafLogo} 
                alt="ZeroBills Leaf" 
                className="profile-logo"
              />
            </div>
            <h1 className="profile-brand-name">
              ZERO <span className="brand-bills">BILLS</span>
            </h1>
            <p className="profile-brand-tagline">Save Your Cash For a Better Future</p>
          </div>

          {/* Form Section */}
          <div className="profile-form-content">
            <h2 className="profile-title">Create Profile</h2>
            <p className="profile-subtitle">Fill in your personal details to get full access to the bidding platform.</p>

            {/* Profile Options */}
            <div className="profile-options">
              {/* Individual */}
              <div 
                className={`profile-card ${selectedProfile === 'individual' ? 'active' : ''}`}
                onClick={() => setSelectedProfile('individual')}
              >
                <div className="profile-icon individual-icon">
                  <i className="fa-solid fa-user"></i>
                </div>
                <h3 className="profile-card-title">Individual</h3>
              </div>

              {/* Company */}
              <div 
                className={`profile-card ${selectedProfile === 'company' ? 'active' : ''}`}
                onClick={() => setSelectedProfile('company')}
              >
                <div className="profile-icon company-icon">
                  <i className="fa-solid fa-building"></i>
                </div>
                <h3 className="profile-card-title">Company</h3>
              </div>
            </div>

            {/* Continue Button */}
            <button 
              className="continue-button"
              onClick={handleContinue}
              disabled={loading}
            >
              {loading ? 'Loading...' : `Continue ${!loading ? '→' : ''}`}
            </button>
            {error && <div className="error-message" style={{ marginTop: '1rem', color: '#d32f2f' }}>{error}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
