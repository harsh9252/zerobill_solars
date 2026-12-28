import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/AddDetailsIndividual.css';
import BrandLogo from '../components/BrandLogo';
import CustomDropdown from '../components/CustomDropdown';
import { updateProfile } from '../api/customer.js';
import { INDIA_STATES, getCitiesForState } from '../data/indiaLocations.js';
import { useAuth } from '../contexts/AuthContext';

export default function AddDetailsIndividual({ onNext, onBack, phoneNumber }) {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    accountType: 'individual',
    fullName: '',
    email: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Use phone from user object (most current) or fallback to prop
  const rawPhone = user?.phone || (phoneNumber && phoneNumber !== 'null' ? phoneNumber : '');
  const currentPhone = rawPhone && rawPhone !== 'null' ? rawPhone : '';
  const formattedPhoneNumber = currentPhone ? `+91-${currentPhone}` : '';

  // Pre-fill form when user data loads (e.g. Google login or new login)
  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      fullName: prev.fullName || user?.full_name || user?.fullName || '',
      email: prev.email || user?.email || localStorage.getItem('registerEmail') || localStorage.getItem('loginEmail') || '',
      phone: prev.phone || currentPhone || '',
    }));
  }, [currentPhone, user?.full_name, user?.fullName, user?.email]);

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

  const handleContinue = async () => {
    try {
      setLoading(true);
      setErrors({});
      
      const response = await updateProfile(formData);
      
      // Redirect to dashboard on success
      navigate('/customer-dashboard');
    } catch (err) {
      // Handle backend validation errors from Zod
      if (err.errors && Array.isArray(err.errors)) {
        const newErrors = {};
        err.errors.forEach(e => {
          // Zod errors have path array like ['fullName'] or nested paths
          const fieldName = Array.isArray(e.path) ? e.path[0] : e.code;
          newErrors[fieldName] = e.message;
        });
        setErrors(newErrors);
      } else {
        setErrors({ general: err.message || 'Failed to update profile' });
      }
    } finally {
      setLoading(false);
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
          <BrandLogo prefix="individual" />

          {/* Form Section */}
          <div className="individual-form-content">
            <h2 className="individual-title">Add Details As Individual</h2>
            <p className="individual-subtitle">Enter your details with name and email address.</p>

            {errors.general && <div className="error-message" style={{ color: '#d32f2f', marginBottom: '1rem' }}>{errors.general}</div>}

            {/* Full Name Field */}
            <div className="form-group">
              <label className="form-label">Full Name *</label>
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

            {/* Phone Number Field (Read-only if already set, editable for Google login) */}
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <i className="fa-solid fa-phone"></i>
                </span>
                {currentPhone ? (
                  <>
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
                  </>
                ) : (
                  <input
                    type="tel"
                    name="phone"
                    placeholder="Enter 10-digit phone number"
                    value={formData.phone || ''}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setFormData(prev => ({ ...prev, phone: val }));
                    }}
                    className="form-input"
                  />
                )}
              </div>
            </div>

            {/* Address Field */}
            <div className="form-group">
              <label className="form-label">Address *</label>
              <div className={`input-wrapper ${errors.address ? 'error' : ''}`}>
                <span className="input-icon">
                  <i className="fa-solid fa-location-dot"></i>
                </span>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="Enter address"
                  className="form-input"
                />
              </div>
              {errors.address && <span className="error-message">{errors.address}</span>}
            </div>

            {/* City and State - Two Columns */}
            <div className="form-row">
              {/* State Field */}
              <div className="form-group form-group-half">
                <label className="form-label">State *</label>
                <div className={`dropdown-with-icon ${errors.state ? 'error' : ''}`}>
                  <span className="input-icon">
                    <i className="fa-solid fa-map"></i>
                  </span>
                  <CustomDropdown
                    options={INDIA_STATES.map(state => ({ label: state, value: state }))}
                    placeholder="Rajasthan"
                    value={formData.state}
                    searchable
                    searchPlaceholder="Search state..."
                    onChange={(value) => handleInputChange({ target: { name: 'state', value } })}
                    variant="light"
                  />
                </div>
                {errors.state && <span className="error-message">{errors.state}</span>}
              </div>

              {/* City Field */}
              <div className="form-group form-group-half">
                <label className="form-label">City *</label>
                <div className={`dropdown-with-icon ${errors.city ? 'error' : ''}`}>
                  <span className="input-icon">
                    <i className="fa-solid fa-city"></i>
                  </span>
                  <CustomDropdown
                    options={formData.state ? getCitiesForState(formData.state).map(city => ({ label: city, value: city })) : []}
                    placeholder="Udaipur"
                    value={formData.city}
                    searchable
                    searchPlaceholder="Search city..."
                    onChange={(value) => handleInputChange({ target: { name: 'city', value } })}
                    disabled={!formData.state}
                    variant="light"
                  />
                </div>
                {errors.city && <span className="error-message">{errors.city}</span>}
              </div>
            </div>

            {/* Pincode Field */}
            <div className="form-group">
              <label className="form-label">Pincode *</label>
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
              disabled={loading}
            >
              {loading ? 'Saving...' : `Continue ${!loading ? '→' : ''}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
