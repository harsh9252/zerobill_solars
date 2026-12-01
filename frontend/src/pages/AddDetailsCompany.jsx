import React, { useState } from 'react';
import '../styles/AddDetailsCompany.css';
import leafLogo from '../assets/leaf.png';
import { userApi } from '../services/api';

export default function AddDetailsCompany({ onNext, onBack, phoneNumber, userType }) {
  const [formData, setFormData] = useState({
    gstNumber: '',
    companyName: '',
    businessEmail: '',
    businessAddress: '',
    city: '',
    state: '',
    pincode: '',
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

    if (!formData.gstNumber.trim()) {
      newErrors.gstNumber = 'GST Number is required';
    } else if (formData.gstNumber.trim().length !== 15) {
      newErrors.gstNumber = 'GST Number must be exactly 15 characters';
    }

    if (!formData.companyName.trim()) {
      newErrors.companyName = 'Company/Business Name is required';
    }

    if (!formData.businessEmail.trim()) {
      newErrors.businessEmail = 'Business Email is required';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.businessEmail)) {
        newErrors.businessEmail = 'Please enter a valid email address';
      }
    }

    if (!formData.businessAddress.trim()) {
      newErrors.businessAddress = 'Business Address is required';
    }

    if (!formData.city.trim()) {
      newErrors.city = 'City is required';
    }

    if (!formData.state.trim()) {
      newErrors.state = 'State is required';
    }

    if (!formData.pincode.trim()) {
      newErrors.pincode = 'Pincode is required';
    } else if (formData.pincode.trim().length !== 6 || !/^\d{6}$/.test(formData.pincode)) {
      newErrors.pincode = 'Pincode must be 6 digits';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleContinue = async () => {
    if (!validateForm()) return;

    try {
      setIsSubmitting(true);
      setErrors(prev => ({ ...prev, general: '' }));

      // Save company details to backend API
      const res = await userApi.updateProfile({
        company_name: formData.companyName,
        gst_number: formData.gstNumber,
        email: formData.businessEmail,
        address: formData.businessAddress,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        profile_type: 'company',
        role: userType || 'vendor'
      });

      // Update local storage user state
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      const updatedUser = {
        ...storedUser,
        ...(res?.data?.user || {}),
        company_name: formData.companyName,
        gst_number: formData.gstNumber,
        email: formData.businessEmail,
        address: formData.businessAddress,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        profile_type: 'company',
        role: userType || 'vendor'
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      localStorage.setItem('selectedProfileType', 'company');
      window.dispatchEvent(new Event('userProfileUpdated'));

      if (onNext) {
        onNext(formData);
      }
    } catch (err) {
      console.error('Failed to save company details to backend:', err);
      setErrors(prev => ({
        ...prev,
        general: err.message || 'Failed to save company details to database. Please try again.'
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="company-container">
      {/* Left Side - Image */}
      <div className="company-left">
        <img 
          src="/login-images/1.jpg" 
          alt="Renewable Energy" 
          className="company-image"
        />
      </div>

      {/* Right Side - Form */}
      <div className="company-right">
        <div className="company-form-wrapper">
          {/* Logo Section */}
          <div className="company-logo-section">
            <div className="logo-rings">
              <div className="ring ring-1"></div>
              <div className="ring ring-2"></div>
              <div className="ring ring-3"></div>
              <img 
                src={leafLogo} 
                alt="ZeroBills Leaf" 
                className="company-logo"
              />
            </div>
            <h1 className="company-brand-name">
              ZERO <span className="brand-bills">BILLS</span>
            </h1>
            <p className="company-brand-tagline">Save Your Cash For a Better Future</p>
          </div>

          {/* Form Section */}
          <div className="company-form-content">
            <h2 className="company-title">
              {userType === 'vendor' ? 'Company & Business Details' : 'Add Details As Company'}
            </h2>
            <p className="company-subtitle">Enter your details with name and email address.</p>

            {errors.general && (
              <div style={{ color: '#ef4444', backgroundColor: '#fee2e2', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '14px', fontWeight: '500' }}>
                {errors.general}
              </div>
            )}

            {/* GST Number and Company Name - Two Columns */}
            <div className="form-row">
              {/* GST Number Field */}
              <div className="form-group form-group-half">
                <label className="form-label">GST Number</label>
                <div className={`input-wrapper ${errors.gstNumber ? 'error' : ''}`}>
                  <span className="input-icon">
                    <i className="fa-solid fa-receipt"></i>
                  </span>
                  <input
                    type="text"
                    name="gstNumber"
                    value={formData.gstNumber}
                    onChange={handleInputChange}
                    placeholder="e.g. 29ABCDE1234F1Z5"
                    className="form-input"
                    maxLength="15"
                  />
                </div>
                {errors.gstNumber && <span className="error-message">{errors.gstNumber}</span>}
              </div>

              {/* Company Name Field */}
              <div className="form-group form-group-half">
                <label className="form-label">Company / Business Name</label>
                <div className={`input-wrapper ${errors.companyName ? 'error' : ''}`}>
                  <span className="input-icon">
                    <i className="fa-solid fa-building"></i>
                  </span>
                  <input
                    type="text"
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleInputChange}
                    placeholder="e.g. Solarex Systems P..."
                    className="form-input"
                  />
                </div>
                {errors.companyName && <span className="error-message">{errors.companyName}</span>}
              </div>
            </div>

            {/* Business Email Field */}
            <div className="form-group business-email-group">
              <label className="form-label">Business Email</label>
              <div className={`input-wrapper ${errors.businessEmail ? 'error' : ''}`}>
                <span className="input-icon">
                  <i className="fa-solid fa-envelope"></i>
                </span>
                <input
                  type="email"
                  name="businessEmail"
                  value={formData.businessEmail}
                  onChange={handleInputChange}
                  placeholder="e.g. contact@solarex.com"
                  className="form-input"
                />
              </div>
              {errors.businessEmail && <span className="error-message">{errors.businessEmail}</span>}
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

            {/* Business Address Field */}
            <div className="form-group">
              <label className="form-label">Business Address</label>
              <div className={`input-wrapper ${errors.businessAddress ? 'error' : ''}`}>
                <span className="input-icon">
                  <i className="fa-solid fa-location-dot"></i>
                </span>
                <input
                  type="text"
                  name="businessAddress"
                  value={formData.businessAddress}
                  onChange={handleInputChange}
                  placeholder="Enter complete office/warehouse address"
                  className="form-input"
                />
              </div>
              {errors.businessAddress && <span className="error-message">{errors.businessAddress}</span>}
            </div>

            {/* City and State - Two Columns */}
            <div className="form-row">
              {/* City Field */}
              <div className="form-group form-group-half">
                <label className="form-label">Add City</label>
                <div className={`input-wrapper ${errors.city ? 'error' : ''}`}>
                  <span className="input-icon">
                    <i className="fa-solid fa-city"></i>
                  </span>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    placeholder="Enter City"
                    className="form-input"
                  />
                </div>
                {errors.city && <span className="error-message">{errors.city}</span>}
              </div>

              {/* State Field */}
              <div className="form-group form-group-half">
                <label className="form-label">Add State</label>
                <div className={`input-wrapper ${errors.state ? 'error' : ''}`}>
                  <span className="input-icon">
                    <i className="fa-solid fa-map"></i>
                  </span>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleInputChange}
                    placeholder="Enter State"
                    className="form-input"
                  />
                </div>
                {errors.state && <span className="error-message">{errors.state}</span>}
              </div>
            </div>

            {/* Pincode Field */}
            <div className="form-group pincode-group">
              <label className="form-label">Pincode</label>
              <div className={`input-wrapper ${errors.pincode ? 'error' : ''}`}>
                <span className="input-icon">
                  <i className="fa-solid fa-envelope"></i>
                </span>
                <input
                  type="text"
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleInputChange}
                  placeholder="e.g. 160001"
                  className="form-input"
                  maxLength="6"
                />
              </div>
              {errors.pincode && <span className="error-message">{errors.pincode}</span>}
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
