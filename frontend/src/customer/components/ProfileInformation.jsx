import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import '../styles/ProfileInformation.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';   
import { getProfile, updateProfile, uploadAvatar, changeEmail } from '../../api/customer.js';
import { fetchAuthorizedFileUrl } from '../../api/client.js';

export default function ProfileInformation({ onBack }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: ''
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
      setFormData({
        fullName: data.user.fullName || '',
        email: data.user.email || '',
        phone: data.user.phone || ''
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
    setFormData({
      ...formData,
      [name]: value
    });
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
      
      await updateProfile({
        accountType: profile?.profile?.profileType || 'individual',
        fullName: formData.fullName,
        email: formData.email,
        address: profile?.profile?.address || '',
        city: profile?.profile?.city || '',
        state: profile?.profile?.state || '',
        pincode: profile?.profile?.pincode || '',
      });
      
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
    if (!formData.fullName) return '?';
    const names = formData.fullName.trim().split(' ');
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
