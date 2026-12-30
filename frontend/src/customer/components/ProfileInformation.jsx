import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import '../styles/ProfileInformation.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';   
import { getProfile, updateProfile, uploadAvatar, changeEmail } from '../../api/customer.js';
import { fetchAuthorizedFileUrl } from '../../api/client.js';
import { INDIA_STATES, getCitiesForState } from '../../data/indiaLocations.js';

export default function ProfileInformation({ onBack }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({
    accountType: 'individual',
    fullName: '',
    email: '',
    phone: '',
    companyName: '',
    gstNumber: '',
    businessEmail: '',
    address: '',
    state: '',
    city: '',
    pincode: ''
  });
  const [avatarBlobUrl, setAvatarBlobUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadProfile();
    
    // Cleanup blob URL on unmount
    return () => {
      if (avatarBlobUrl) {
        URL.revokeObjectURL(avatarBlobUrl);
      }
    };
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const data = await getProfile();
      setProfile(data);
      const accountType = data.profile?.profileType || data.user?.accountType || 'individual';
      setFormData({
        accountType,
        fullName: data.user.fullName || '',
        email: data.user.email || '',
        phone: data.user.phone || '',
        companyName: data.profile?.companyName || (accountType === 'company' ? data.user.fullName || '' : ''),
        gstNumber: data.profile?.gstNumber || '',
        businessEmail: data.profile?.businessEmail || (accountType === 'company' ? data.user.email || '' : ''),
        address: data.profile?.address || '',
        state: data.profile?.state || '',
        city: data.profile?.city || '',
        pincode: data.profile?.pincode || ''
      });
      
      // Load avatar if exists
      if (data.user.avatarPath) {
        try {
          const avatarUrl = getAvatarUrl(data.user.avatarPath);
          const blobUrl = await fetchAuthorizedFileUrl(avatarUrl);
          setAvatarBlobUrl(blobUrl);
        } catch {
          // Fall back to initials if avatar file is missing (e.g. 404)
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'state') {
      const validCities = getCitiesForState(value);
      setFormData({
        ...formData,
        state: value,
        city: validCities.includes(formData.city) ? formData.city : ''
      });
    } else if (name === 'gstNumber') {
      setFormData({
        ...formData,
        gstNumber: value.toUpperCase()
      });
    } else {
      setFormData({
        ...formData,
        [name]: value
      });
    }
    setSuccess('');
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setSaving(true);
      setError('');
      await uploadAvatar(file);
      setSuccess('Avatar uploaded successfully');
      // Revoke old blob URL
      if (avatarBlobUrl) {
        URL.revokeObjectURL(avatarBlobUrl);
      }
      // Reload profile to get new avatar path
      await loadProfile();
    } catch (err) {
      setError(err.message || 'Avatar upload failed');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError('');
      
      const payload =
        formData.accountType === 'company'
          ? {
              accountType: 'company',
              companyName: formData.companyName,
              gstNumber: formData.gstNumber.trim().toUpperCase(),
              businessEmail: formData.businessEmail,
              address: formData.address,
              city: formData.city,
              state: formData.state,
              pincode: formData.pincode,
            }
          : {
              accountType: 'individual',
              fullName: formData.fullName,
              email: formData.email,
              address: formData.address,
              city: formData.city,
              state: formData.state,
              pincode: formData.pincode,
            };

      await updateProfile(payload);
      
      setSuccess('Profile updated successfully');
      await loadProfile();
    } catch (err) {
      // Handle backend validation errors from Zod
      if (err.errors && Array.isArray(err.errors)) {
        const errorMessages = err.errors.map(e => e.message).join('; ');
        setError(errorMessages);
      } else {
        setError(err.message || 'Failed to update profile');
      }
    } finally {
      setSaving(false);
    }
  };

  // Get initials for avatar
  const getInitials = () => {
    const displayName = formData.accountType === 'company' ? formData.companyName : formData.fullName;
    if (!displayName) return '?';
    const names = displayName.trim().split(' ');
    return names.map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  // Get avatar URL
  const getAvatarUrl = (avatarPath) => {
    if (!avatarPath) return null;
    
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
    return `${API_URL}/files/${avatarPath}`;
  };

  if (loading) {
    return (
      <div className="profile-info-container">
        <div style={{ padding: '2rem', textAlign: 'center' }}>Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="profile-info-container">
      {/* Header with Back Button */}
      <div className="profile-header">
        <button className="profile-back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h1 className="profile-title">Profile Information</h1>
      </div>

      {/* Status Messages */}
      {error && <div className="error-message" style={{ color: '#d32f2f', margin: '1rem 0' }}>{error}</div>}
      {success && <div className="success-message" style={{ color: '#388e3c', margin: '1rem 0' }}>{success}</div>}

      {/* Profile Picture */}
      <div className="profile-picture-section">
        <div className="profile-picture">
          <div className="profile-avatar">
            {avatarBlobUrl ? (
              <img 
                src={avatarBlobUrl} 
                alt="Profile" 
                style={{ 
                  width: '100%', 
                  height: '100%', 
                  objectFit: 'cover', 
                  borderRadius: '50%' 
                }} 
              />
            ) : (
              <span>{getInitials()}</span>
            )}
          </div>
          <label className="profile-picture-edit" style={{ cursor: 'pointer' }}>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="12" cy="13" r="4" stroke="currentColor" strokeWidth="2"/>
            </svg>
            <input
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              disabled={saving}
              style={{ display: 'none' }}
            />
          </label>
        </div>
      </div>

      {/* Form Fields */}
      <div className="profile-form">
        {formData.accountType === 'company' ? (
          <>
            {/* Company Name */}
            <div className="form-field">
              <label className="form-label">Company Name</label>
              <div className="input-wrapper">
                <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9v.01M9 12v.01M9 15v.01M9 18v.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <input
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="Enter company name"
                />
              </div>
            </div>

            {/* GST Number */}
            <div className="form-field">
              <label className="form-label">GST Number (GSTIN)</label>
              <div className="input-wrapper">
                <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <input
                  type="text"
                  name="gstNumber"
                  value={formData.gstNumber}
                  onChange={handleChange}
                  className="form-input"
                  maxLength={15}
                  placeholder="15-character GSTIN"
                />
              </div>
            </div>

            {/* Business Email */}
            <div className="form-field">
              <label className="form-label">Business Email</label>
              <div className="input-wrapper">
                <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="m22 6-10 7L2 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <input
                  type="email"
                  name="businessEmail"
                  value={formData.businessEmail}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="Enter business email"
                />
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Full Name */}
            <div className="form-field">
              <label className="form-label">Full Name</label>
              <div className="input-wrapper">
                <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>
            </div>

            {/* Email Address */}
            <div className="form-field">
              <label className="form-label">Email Address (optional)</label>
              <div className="input-wrapper">
                <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="m22 6-10 7L2 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>
            </div>
          </>
        )}

        {/* Phone Number */}
        <div className="form-field">
          <label className="form-label">Phone Number (Verified)</label>
          <div className="input-wrapper">
            <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              className="form-input"
              disabled
            />
          </div>
        </div>

        {/* Address */}
        <div className="form-field">
          <label className="form-label">Address</label>
          <div className="input-wrapper">
            <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="12" cy="10" r="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              className="form-input"
              placeholder="Enter street address"
            />
          </div>
        </div>

        {/* State */}
        <div className="form-field">
          <label className="form-label">State</label>
          <div className="input-wrapper">
            <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <select
              name="state"
              value={formData.state}
              onChange={handleChange}
              className="form-input"
            >
              <option value="">Select State</option>
              {INDIA_STATES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
        </div>

        {/* City */}
        <div className="form-field">
          <label className="form-label">City</label>
          <div className="input-wrapper">
            <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M3 21h18M9 8h1M9 12h1M9 16h1M14 8h1M14 12h1M14 16h1M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <select
              name="city"
              value={formData.city}
              onChange={handleChange}
              className="form-input"
              disabled={!formData.state}
            >
              <option value="">{formData.state ? 'Select City' : 'Select State first'}</option>
              {getCitiesForState(formData.state).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Pincode */}
        <div className="form-field">
          <label className="form-label">Pincode</label>
          <div className="input-wrapper">
            <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M4 4h16v16H4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M9 9h6v6H9z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <input
              type="text"
              name="pincode"
              value={formData.pincode}
              onChange={handleChange}
              className="form-input"
              maxLength={6}
              placeholder="6-digit pincode"
            />
          </div>
        </div>

        {/* Save Button */}
        <button className="save-changes-btn" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </div>
  );
}
