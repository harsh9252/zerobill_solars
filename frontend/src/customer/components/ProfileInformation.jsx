import React, { useState, useEffect, useRef } from 'react';
import '../styles/ProfileInformation.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';   
import { authApi, userApi } from '../../services/api';

export default function ProfileInformation({ onBack }) {
  const [formData, setFormData] = useState({
    fullName: '',
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    gstNumber: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    avatarUrl: '',
    profileType: 'individual'
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const fileInputRef = useRef(null);

  // Fetch real profile from backend / localStorage
  useEffect(() => {
    const loadProfile = async () => {
      try {
        // First check localStorage for immediate render
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        const storedPhone = localStorage.getItem('phoneNumber') || '';
        
        setFormData({
          fullName: storedUser.full_name || '',
          companyName: storedUser.company_name || '',
          contactPerson: storedUser.contact_person || '',
          email: storedUser.email || '',
          phone: storedUser.phone_number || (storedPhone ? `+91-${storedPhone}` : ''),
          gstNumber: storedUser.gst_number || '',
          address: storedUser.address || '',
          city: storedUser.city || '',
          state: storedUser.state || '',
          pincode: storedUser.pincode || '',
          avatarUrl: storedUser.avatar_url || '',
          profileType: storedUser.profile_type || 'individual'
        });

        // Fetch fresh profile from backend API
        const token = localStorage.getItem('auth_token');
        if (token) {
          const res = await authApi.getMe();
          if (res?.data?.user) {
            const u = res.data.user;
            setFormData({
              fullName: u.full_name || '',
              companyName: u.company_name || '',
              contactPerson: u.contact_person || '',
              email: u.email || '',
              phone: u.phone_number ? (u.phone_number.startsWith('+') ? u.phone_number : `+91-${u.phone_number}`) : '',
              gstNumber: u.gst_number || '',
              address: u.address || '',
              city: u.city || '',
              state: u.state || '',
              pincode: u.pincode || '',
              avatarUrl: u.avatar_url || '',
              profileType: u.profile_type || 'individual'
            });
            localStorage.setItem('user', JSON.stringify(u));
          }
        }
      } catch (err) {
        console.warn('Could not fetch latest user profile from server:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Handle image upload from computer / phone
  const handleImageClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage({ text: 'Please select a valid image file (PNG, JPG, etc.)', type: 'error' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage({ text: 'Image size should be less than 5MB', type: 'error' });
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const base64Image = reader.result;
      setFormData(prev => ({ ...prev, avatarUrl: base64Image }));

      try {
        await userApi.updateProfile({ avatar_url: base64Image });
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({ ...storedUser, avatar_url: base64Image }));
        window.dispatchEvent(new Event('userProfileUpdated'));
        setMessage({ text: 'Profile picture updated successfully!', type: 'success' });
        setTimeout(() => setMessage({ text: '', type: '' }), 3000);
      } catch (err) {
        console.error('Error saving profile image:', err);
        setMessage({ text: 'Photo updated locally. (DB save: ' + (err.message || 'error') + ')', type: 'error' });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setMessage({ text: '', type: '' });

      await userApi.updateProfile({
        full_name: formData.fullName,
        company_name: formData.companyName,
        contact_person: formData.contactPerson,
        email: formData.email,
        gst_number: formData.gstNumber,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        avatar_url: formData.avatarUrl || undefined
      });

      // Update localStorage
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({
        ...storedUser,
        full_name: formData.fullName,
        company_name: formData.companyName,
        contact_person: formData.contactPerson,
        email: formData.email,
        gst_number: formData.gstNumber,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        avatar_url: formData.avatarUrl || storedUser.avatar_url || ''
      }));

      window.dispatchEvent(new Event('userProfileUpdated'));
      setMessage({ text: 'Profile updated successfully!', type: 'success' });
      setTimeout(() => setMessage({ text: '', type: '' }), 3000);
    } catch (err) {
      console.error('Save profile error:', err);
      setMessage({ text: err.message || 'Failed to update profile.', type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  // Get initials for avatar
  const getInitials = (name, companyName) => {
    const displayName = name || companyName;
    if (!displayName) return 'U';
    const parts = displayName.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return displayName.slice(0, 2).toUpperCase();
  };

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

      {/* Profile Picture */}
      <div className="profile-picture-section">
        {/* Hidden file input */}
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept="image/*" 
          style={{ display: 'none' }} 
        />

        <div className="profile-picture">
          <div 
            className="profile-avatar" 
            onClick={handleImageClick}
            style={formData.avatarUrl ? { background: 'none' } : {}}
          >
            {formData.avatarUrl ? (
              <img 
                src={formData.avatarUrl} 
                alt="Profile" 
              />
            ) : (
              <span>{getInitials(formData.fullName, formData.companyName)}</span>
            )}
          </div>
          <button className="profile-picture-edit" onClick={handleImageClick} type="button" title="Upload Photo">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="12" cy="13" r="4" stroke="currentColor" strokeWidth="2"/>
            </svg>
          </button>
        </div>
      </div>

      {message.text && (
        <div style={{
          padding: '10px 15px',
          borderRadius: '8px',
          marginBottom: '15px',
          fontSize: '14px',
          textAlign: 'center',
          backgroundColor: message.type === 'success' ? '#e6f7ed' : '#fee2e2',
          color: message.type === 'success' ? '#047857' : '#b91c1c'
        }}>
          {message.text}
        </div>
      )}

      {/* Form Fields */}
      <div className="profile-form">
        {/* If Company, show Company Name & GST */}
        {formData.profileType === 'company' && (
          <>
            <div className="form-field">
              <label className="form-label">Company / Business Name</label>
              <div className="input-wrapper">
                <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M3 21h18M3 7v14M21 7v14M6 7V3h12v4M9 11h2M13 11h2M9 15h2M13 15h2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <input
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="Enter Company Name"
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label">GST Number</label>
              <div className="input-wrapper">
                <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M9 12h6M9 16h6M4 4h16v16H4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <input
                  type="text"
                  name="gstNumber"
                  value={formData.gstNumber}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="GST Number"
                />
              </div>
            </div>
          </>
        )}

        {/* Full Name / Contact Person */}
        <div className="form-field">
          <label className="form-label">{formData.profileType === 'company' ? 'Contact Person Name' : 'Full Name'}</label>
          <div className="input-wrapper">
            <svg className="input-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <input
              type="text"
              name={formData.profileType === 'company' ? 'contactPerson' : 'fullName'}
              value={formData.profileType === 'company' ? formData.contactPerson : formData.fullName}
              onChange={handleChange}
              className="form-input"
              placeholder={formData.profileType === 'company' ? 'Contact Person' : 'Full Name'}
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

        {/* If Company, show Address, City, State, Pincode */}
        {formData.profileType === 'company' && (
          <>
            <div className="form-field">
              <label className="form-label">Business Address</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="Business Address"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
              <div className="form-field">
                <label className="form-label">City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="City"
                />
              </div>
              <div className="form-field">
                <label className="form-label">State</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="State"
                />
              </div>
              <div className="form-field">
                <label className="form-label">Pincode</label>
                <input
                  type="text"
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="Pincode"
                />
              </div>
            </div>
          </>
        )}

        {/* Save Button */}
        <button className="save-changes-btn" onClick={handleSave} disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save Changes'}
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </div>
  );
}
