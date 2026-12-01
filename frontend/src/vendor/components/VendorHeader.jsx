import React, { useState, useRef, useEffect } from 'react';
import LanguageSelector from '../../components/LanguageSelector';
import '../styles/VendorHeader.css';
import '../styles/VendorResponsive.css';
import logo from '../../assets/logo-2.png';

const modes = ['B2C', 'B2B'];

const BagIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 8h12l-1 12H7L6 8z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M9 8V7a3 3 0 016 0v1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const ChevronDownIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function VendorHeader({
  mode = 'B2C',
  onSwitchMode,
  notificationCount = 1,
  avatar = '',
  avatarInitials = '',
  onChatClick,
  onNotificationClick,
  onProfileClick,
}) {
  const [modeOpen, setModeOpen] = useState(false);
  const modeRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (modeRef.current && !modeRef.current.contains(e.target)) setModeOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleModeSelect = (m) => {
    setModeOpen(false);
    if (m !== mode && onSwitchMode) onSwitchMode(m);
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
        {/* B2C / B2B mode */}
        <div className="mode-selector-wrapper" ref={modeRef}>
          <button type="button" className="btn-mode" onClick={() => setModeOpen((o) => !o)}>
            <span className="mode-icon"><BagIcon /></span>
            {mode}
            <span className="mode-arrow"><ChevronDownIcon /></span>
          </button>
          {modeOpen && (
            <div className="mode-dropdown">
              {modes.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`mode-option ${m === mode ? 'active' : ''}`}
                  onClick={() => handleModeSelect(m)}
                >
                  {m}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lang-slot">
          <LanguageSelector />
        </div>

        <button className="header-icon-btn chat-btn" type="button" onClick={onChatClick}>
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
          </svg>
        </button>

        <button className="header-icon-btn notification-btn" type="button" onClick={onNotificationClick}>
          {notificationCount > 0 && <span className="notification-dot">{notificationCount}</span>}
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
          </svg>
        </button>

        <button className="header-icon-btn profile-btn" type="button" onClick={onProfileClick}>
          {avatar ? (
            <img className="profile-img" src={avatar} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
          ) : avatarInitials ? (
            <span style={{ fontSize: '12px', fontWeight: '700', color: 'inherit', letterSpacing: '0.5px' }}>{avatarInitials}</span>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
          )}
        </button>
      </div>
    </header>
  );
}