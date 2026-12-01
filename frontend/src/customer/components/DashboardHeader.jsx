import React, { useState, useEffect } from 'react';
import LanguageSelector from '../../components/LanguageSelector';
import '../styles/DashboardHeader.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';   
import logo from '../../assets/logo-2.png';

export default function DashboardHeader({ onProfileClick }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch { return {}; }
  });

  // Re-sync user info if updated elsewhere
  useEffect(() => {
    const handleStorage = () => {
      try {
        setUser(JSON.parse(localStorage.getItem('user') || '{}'));
      } catch { }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('userProfileUpdated', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('userProfileUpdated', handleStorage);
    };
  }, []);

  const getInitials = () => {
    const name = user.full_name || user.company_name || '';
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <header className="dashboard-header">
      <div className="header-left">
        <div className="logo">
          <img src={logo} alt="ZEROBILLS" className="logo-image" />
          <div className="logo-text-group">
            <span className="logo-text">ZERO <span className="logo-bills">BILLS</span></span>
            <p className="logo-tagline">Save Your Cash For a Better Future</p>
          </div>
        </div>
      </div>
      <div className="header-right">
        <LanguageSelector />
        <button className="header-icon-btn chat-btn">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
          </svg>
        </button>
        <button className="header-icon-btn notification-btn">
          <span className="notification-dot">1</span>
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
          </svg>
        </button>

        {/* Profile Button — shows photo if uploaded, else initials */}
        <button 
          className="header-icon-btn profile-btn"
          onClick={onProfileClick}
          title="My Profile / Account"
          style={{ 
            overflow: 'hidden', 
            padding: user.avatar_url ? '0' : undefined,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {user.avatar_url ? (
            <img 
              src={user.avatar_url} 
              alt="Profile" 
              style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
            />
          ) : (
            user.full_name || user.company_name ? (
              <span style={{ fontSize: '12px', fontWeight: '700', color: 'inherit', letterSpacing: '0.5px' }}>
                {getInitials()}
              </span>
            ) : (
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            )
          )}
        </button>
      </div>
    </header>
  );
}
