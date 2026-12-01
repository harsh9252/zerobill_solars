import React, { useState } from 'react';
import '../styles/AddDetailsIndividual.css';
import leafLogo from '../assets/leaf.png';
import { userApi } from '../services/api';

export default function AddDetailsIndividual({ onNext, onBack, phoneNumber }) {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Format phone number with country code
  const formattedPhoneNumber = `+91-${phoneNumber}`;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }

    if (formData.email.trim()) {
      // Only validate email format if it's provided (optional field)
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleContinue = async () => {
    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      // Save to backend database
      await userApi.updateProfile({
        full_name: formData.fullName,
        email: formData.email || undefined,
        profile_type: 'individual'
      });

      // Update local storage user object
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      const updatedUser = {
        ...storedUser,
        full_name: formData.fullName,
        email: formData.email || storedUser.email,
        profile_type: 'individual'
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));

      if (onNext) {
        onNext(formData);
      }
    } catch (err) {
      console.error('Failed to update profile:', err);
      // Even if network fails, proceed gracefully
      if (onNext) {
        onNext(formData);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="individual-container">
      {/* Left Side - Image */}
      <div className="individual-left">
        <img 
          src="/login-images/1.jpg" 
          alt="Renewable Energy" 
          className="individual-image"
        />
      </div>

      {/* Right Side - Form */}
      <div className="individual-right">
        <div className="individual-form-wrapper">
          {/* Logo Section */}
          <div className="individual-logo-section">
            <div className="logo-rings">
              <div className="ring ring-1"></div>
              <div className="ring ring-2"></div>
              <div className="ring ring-3"></div>
              <img 
                src={leafLogo} 
                alt="ZeroBills Leaf" 
                className="individual-logo"
              />
            </div>
            <h1 className="individual-brand-name">
              ZERO <span className="brand-bills">BILLS</span>
            </h1>
            <p className="individual-brand-tagline">Save Your Cash For a Better Future</p>
          </div>

          {/* Form Section */}
          <div className="individual-form-content">
            <h2 className="individual-title">Add Details As Individual</h2>
            <p className="individual-subtitle">Enter your details with name and email address.</p>

            {/* Full Name Field */}
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <div className={`input-wrapper ${errors.fullName ? 'error' : ''}`}>
                <span className="input-icon">
                  <i className="fa-solid fa-user"></i>
                </span>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  placeholder="Enter Name"
                  className="form-input"
                />
              </div>
              {errors.fullName && <span className="error-message">{errors.fullName}</span>}
            </div>

            {/* Email Field */}
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className={`input-wrapper ${errors.email ? 'error' : ''}`}>
                <span className="input-icon">
                  <i className="fa-solid fa-envelope"></i>
                </span>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Enter email id"
                  className="form-input"
                />
                <span className="optional-text">(optional)</span>
              </div>
              {errors.email && <span className="error-message">{errors.email}</span>}
            </div>

            {/* Phone Number Field (Read-only) */}
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <i className="fa-solid fa-phone"></i>
                </span>
                <input
                  type="text"
                  value={formattedPhoneNumber}
                  readOnly
                  className="form-input read-only"
                  disabled
                />
                <span className="checkmark-icon">
                  <i className="fa-solid fa-check"></i>
                </span>
              </div>
            </div>

            {/* Continue Button */}
            <button 
              className="continue-button"
              onClick={handleContinue}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving...' : (
                <>
                  Continue <span className="arrow">→</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
