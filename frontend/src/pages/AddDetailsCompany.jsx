import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import '../styles/AddDetailsCompany.css';
import BrandLogo from '../components/BrandLogo';
import CustomDropdown from '../components/CustomDropdown';
import { updateProfile } from '../api/customer.js';
import { INDIA_STATES, getCitiesForState } from '../data/indiaLocations.js';

export default function AddDetailsCompany({ onNext, onBack, phoneNumber, userType }) {
  const { user, activeRole } = useAuth(); // Get actual user & role from auth context
  const actualUserType = userType || activeRole || localStorage.getItem('userType');

  const rawPhone = user?.phone || (phoneNumber && phoneNumber !== 'null' ? phoneNumber : '');
  const currentPhone = rawPhone && rawPhone !== 'null' ? rawPhone : '';
  const formattedPhoneNumber = currentPhone ? `+91-${currentPhone}` : '';

  const [formData, setFormData] = useState({
    accountType: 'company',
    gstNumber: '',
    companyName: '',
    businessEmail: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      businessEmail: prev.businessEmail || user?.email || localStorage.getItem('registerEmail') || localStorage.getItem('loginEmail') || '',
      phone: prev.phone || currentPhone || '',
    }));
  }, [currentPhone, user?.email]);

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
      
      console.log('handleContinue: actualUserType =', actualUserType);
      
      // For vendor, use vendor API
      if (actualUserType === 'vendor') {
        console.log('Calling vendor API...');
        const vendorApi = await import('../api/vendor.js');
        await vendorApi.updateCompanyDetails({
          companyName: formData.companyName,
          gstNumber: formData.gstNumber,
          panNumber: formData.gstNumber ? formData.gstNumber.substring(2, 12) : '', // Extract PAN from GST
          businessEmail: formData.businessEmail,
          address: formData.address,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode,
          yearsOfExperience: 0
        });
        
        // Navigate to bank details
        navigate('/bank');
      } else {
        // For customer, use customer API (existing)
        console.log('Calling customer API for actualUserType:', actualUserType);
        await updateProfile(formData);
        navigate('/customer-dashboard');
      }
    } catch (err) {
      console.error('Update profile error:', err);
      // Handle backend validation errors from Zod
      if (err.errors && Array.isArray(err.errors)) {
        const newErrors = {};
        err.errors.forEach(e => {
          // Zod errors have path array like ['gstNumber'] or nested paths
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
          <BrandLogo prefix="company" />

          {/* Form Section */}
          <div className="company-form-content">
            <h2 className="company-title">
              {userType === 'vendor' ? 'Company & Business Details' : 'Add Details As Company'}
            </h2>
            <p className="company-subtitle">Enter your details with name and email address.</p>

            {errors.general && <div className="error-message" style={{ color: '#d32f2f', marginBottom: '1rem' }}>{errors.general}</div>}

            {/* GST Number and Company Name - Two Columns */}
            <div className="form-row">
              {/* GST Number Field */}
              <div className="form-group form-group-half">
                <label className="form-label">GST Number *</label>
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
                <label className="form-label">Company / Business Name *</label>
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
              <label className="form-label">Business Email *</label>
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

            {/* Business Address Field */}
            <div className="form-group">
              <label className="form-label">Business Address *</label>
              <div className={`input-wrapper ${errors.address ? 'error' : ''}`}>
                <span className="input-icon">
                  <i className="fa-solid fa-location-dot"></i>
                </span>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  placeholder="Enter complete office/warehouse address"
                  className="form-input"
                />
              </div>
              {errors.address && <span className="error-message">{errors.address}</span>}
            </div>

            {/* City and State - Two Columns */}
            <div className="form-row">
              {/* State Field */}
              <div className="form-group form-group-half">
                <CustomDropdown
                  label="State *"
                  options={INDIA_STATES.map(state => ({ value: state, label: state }))}
                  placeholder="Select State"
                  value={formData.state}
                  onChange={(value) => handleInputChange({ target: { name: 'state', value } })}
                  disabled={false}
                  variant="light"
                  searchable
                  searchPlaceholder="Search state..."
                />
                {errors.state && <span className="error-message">{errors.state}</span>}
              </div>

              {/* City Field */}
              <div className="form-group form-group-half">
                <CustomDropdown
                  label="City *"
                  options={formData.state ? getCitiesForState(formData.state).map(city => ({ value: city, label: city })) : []}
                  placeholder="Select City"
                  value={formData.city}
                  onChange={(value) => handleInputChange({ target: { name: 'city', value } })}
                  disabled={!formData.state}
                  variant="light"
                  searchable
                  searchPlaceholder="Search city..."
                />
                {errors.city && <span className="error-message">{errors.city}</span>}
              </div>
            </div>

            {/* Pincode Field */}
            <div className="form-group pincode-group">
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
