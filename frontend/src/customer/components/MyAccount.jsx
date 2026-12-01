import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/MyAccount.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';   
import { authApi } from '../../services/api';
import ProfileInformation from './ProfileInformation';
import LanguageSettings from './LanguageSettings';
import HelpSupport from './HelpSupport';
import ContactUs from './ContactUs';
import TermsConditions from './TermsConditions';
import Disputes from './Disputes';
import DefectLiability from './DefectLiability';
import AnnualMaintenance from './AnnualMaintenance';

export default function MyAccount() {
  const [activeSection, setActiveSection] = useState(null);
  const navigate = useNavigate();

  // Load user from localStorage and listen for updates
  const [storedUser, setStoredUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
  });

  useEffect(() => {
    const syncUser = () => {
      try {
        setStoredUser(JSON.parse(localStorage.getItem('user') || '{}'));
      } catch { }
    };
    window.addEventListener('storage', syncUser);
    window.addEventListener('userProfileUpdated', syncUser);
    return () => {
      window.removeEventListener('storage', syncUser);
      window.removeEventListener('userProfileUpdated', syncUser);
    };
  }, []);

  const getInitials = () => {
    const name = storedUser.full_name || storedUser.company_name || '';
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch (e) {
      console.error('Logout error:', e);
    } finally {
      localStorage.clear();
      navigate('/');
    }
  };

  // If a section is active, render that section
  if (activeSection === 'profile') {
    return <ProfileInformation onBack={() => setActiveSection(null)} />;
  }

  if (activeSection === 'language') {
    return <LanguageSettings onBack={() => setActiveSection(null)} />;
  }

if (activeSection === 'help') {
  return <HelpSupport onBack={() => setActiveSection(null)} />;
}
if (activeSection === 'contact') {
  return <ContactUs onBack={() => setActiveSection(null)} />;
}
if (activeSection === 'terms') {
  return <TermsConditions onBack={() => setActiveSection(null)} />;
}
if (activeSection === 'disputes') {
  return <Disputes onBack={() => setActiveSection(null)} />;
}
if (activeSection === 'dlp') {
  return <DefectLiability onBack={() => setActiveSection(null)} />;
}
if (activeSection === 'amc') {
  return <AnnualMaintenance onBack={() => setActiveSection(null)} />;
}
  return (
    <div className="my-account-container">
      <h1 className="account-title">My Account</h1>

      {/* User Profile Summary Card */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '14px',
        padding: '16px',
        background: 'var(--primary-50, #f0fdf4)',
        borderRadius: '12px',
        marginBottom: '20px',
        cursor: 'pointer'
      }} onClick={() => setActiveSection('profile')}>
        <div style={{
          width: '52px',
          height: '52px',
          borderRadius: '50%',
          background: 'var(--primary-600, #16a34a)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          flexShrink: 0,
          fontSize: '18px',
          fontWeight: '700',
          color: '#fff'
        }}>
          {storedUser.avatar_url ? (
            <img src={storedUser.avatar_url} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
          ) : (
            <span>{getInitials()}</span>
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: '600', fontSize: '15px', color: 'var(--gray-900, #111)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {storedUser.full_name || storedUser.company_name || 'Your Name'}
          </div>
          <div style={{ fontSize: '13px', color: 'var(--gray-500, #6b7280)', marginTop: '2px' }}>
            {storedUser.phone_number || storedUser.email || 'View Profile →'}
          </div>
        </div>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>

      {/* Account & Preferences Section */}
      <section className="account-section">
        <h2 className="section-title">ACCOUNT & PREFERENCES</h2>
        
        <button className="account-menu-item" onClick={() => setActiveSection('profile')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" fill="currentColor"/>
            </svg>
            <span>Profile Information</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <button className="account-menu-item" onClick={() => setActiveSection('language')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
              <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <span>Language</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

       <button className="account-menu-item" onClick={() => setActiveSection('disputes')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M9 11H3v2h6v-2zm0-4H3v2h6V7zm4 8v6h2v-6h-2zm-4-4H3v2h6v-2zm10 8v2h-6v-2h6zM9 7v2h12V7H9zm4 10h8v-2h-8v2z" fill="currentColor"/>
            </svg>
            <span>Disputes</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

       <button className="account-menu-item" onClick={() => setActiveSection('amc')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zM6 20V4h7v5h5v11H6z" fill="currentColor"/>
            </svg>
            <span>Annual Maintenance Contract</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

       <button className="account-menu-item" onClick={() => setActiveSection('dlp')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill="currentColor"/>
            </svg>
            <span>Defect Liability Period</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

       <button className="account-menu-item" onClick={() => setActiveSection('help')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z" fill="currentColor"/>
            </svg>
            <span>Help & Support</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </section>

      {/* Switch to Vendor Card */}
      <div className="vendor-switch-card">
        <div className="vendor-switch-icon">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 3L21 8L16 13M8 11L3 16L8 21M21 8H3M3 16H21" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div className="vendor-switch-content">
          <h3>Switch to Vendor</h3>
          <p>Manage your services and orders as a vendor</p>
        </div>
        <button className="vendor-switch-btn">Switch →</button>
      </div>

      {/* Legal Section */}
      <section className="account-section">
        <h2 className="section-title">LEGAL</h2>
        
       <button className="account-menu-item" onClick={() => setActiveSection('contact')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14H4V8l8 5 8-5v10zm-8-7L4 6h16l-8 5z" fill="currentColor"/>
            </svg>
            <span>Contact Us</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

       <button className="account-menu-item" onClick={() => setActiveSection('terms')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z" fill="currentColor"/>
            </svg>
            <span>Terms & Conditions</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <button className="account-menu-item">
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" fill="currentColor"/>
            </svg>
            <span>About Us</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <button className="account-menu-item">
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z" fill="currentColor"/>
            </svg>
            <span>Privacy Policy</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <button className="account-menu-item" onClick={handleLogout}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M17 8l-1.41 1.41L17.17 11H9v2h8.17l-1.58 1.58L17 16l4-4-4-4zM5 5h7V3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h7v-2H5V5z" fill="currentColor"/>
            </svg>
            <span style={{ color: '#ef4444' }}>Log Out</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </section>
    </div>
  );
}
