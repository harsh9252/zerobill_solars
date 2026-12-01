import React, { useState, useEffect } from 'react';
import '../styles/VendorLeftSidebar.css';
import '../styles/VendorResponsive.css';
import switchBg from '../images/leftSidebar/1.jpg';
/* ---------- Icons ---------- */
const HomeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M4 10.5L12 4l8 6.5V19a1 1 0 01-1 1H5a1 1 0 01-1-1v-8.5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M9.5 20v-6h5v6" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

const BriefcaseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="7" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.8" />
    <path d="M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M3 13h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const FileIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7 3h7l4 4v14H7V3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M10 12h5M10 16h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const UserIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
    <path d="M4 20c1-3.5 4-5.5 8-5.5s7 2 8 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const WalletIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="6" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.8" />
    <path d="M3 10h18M16 15h2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const SwitchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M4 8h14l-3-3M20 16H6l3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const StarIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9L12 2.5z" />
  </svg>
);

/* ---------- Data (API se aayega) ---------- */
const vendor = {
  initials: 'ST',
  name: 'SolarTech Solutions',
  rating: 4.8,
  reviews: 126,
  exp: 8,
};

const revenue = {
  total: '₹12,45,000',
  openBids: '07',
  activeJobs: '05',
  dlpRequests: '02',
};

const navItems = [
  { key: 'dashboard', label: 'Dashboard', Icon: HomeIcon },
  { key: 'opportunities', label: 'All Opportunities', Icon: BriefcaseIcon },
  { key: 'projects', label: 'My Projects', Icon: FileIcon },
  { key: 'account', label: 'My Account', Icon: UserIcon },
];

/* ---------- Component ---------- */
export default function VendorLeftSidebar({ activeKey = 'dashboard', onNavigate, onSwitch }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
  });

  useEffect(() => {
    const handleUpdate = () => {
      try { setCurrentUser(JSON.parse(localStorage.getItem('user') || '{}')); } catch {}
    };
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('userProfileUpdated', handleUpdate);
    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('userProfileUpdated', handleUpdate);
    };
  }, []);

  const vendorName = currentUser.company_name || currentUser.full_name || 'Solar Energy Partner';
  const getInitials = (name) => {
    if (!name) return 'SO';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <>
      {/* Profile */}
      <section 
        className="vls-card vls-profile" 
        style={{ cursor: 'pointer' }}
        onClick={() => onNavigate && onNavigate('account')}
      >
        {currentUser.avatar_url ? (
          <img 
            src={currentUser.avatar_url} 
            alt="Vendor" 
            className="vls-avatar" 
            style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover' }} 
          />
        ) : (
          <span className="vls-avatar">{getInitials(vendorName)}</span>
        )}
        <div className="vls-profile-info">
          <h2 className="vls-name" style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '170px' }}>
            {vendorName}
          </h2>
          <p className="vls-meta">
            <span className="vls-star"><StarIcon /></span>
            {vendor.rating} ({vendor.reviews}) • {vendor.exp} yrs exp
          </p>
        </div>
      </section>

      {/* Nav */}
      <nav className="vls-card vls-nav">
        {navItems.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            className={`vls-nav-item ${activeKey === key ? 'active' : ''}`}
            onClick={() => onNavigate && onNavigate(key)}
          >
            <span className="vls-nav-icon"><Icon /></span>
            {label}
          </button>
        ))}
      </nav>

      {/* Revenue */}
      <section className="vls-card vls-revenue">
        <p className="vls-revenue-label">
          <span className="vls-revenue-icon"><WalletIcon /></span>
          TOTAL REVENUE
        </p>
        <h3 className="vls-revenue-amount">{revenue.total}</h3>
        <div className="vls-revenue-divider" />
        <div className="vls-stats">
          <div className="vls-stat">
            <b className="green">{revenue.openBids}</b>
            <span>OPEN BIDS</span>
          </div>
          <div className="vls-stat">
            <b className="green">{revenue.activeJobs}</b>
            <span>ACTIVE JOBS</span>
          </div>
          <div className="vls-stat">
            <b className="amber">{revenue.dlpRequests}</b>
            <span>DLP REQUEST</span>
          </div>
        </div>
      </section>

      {/* Switch to B2B */}
     <section
  className="vls-switch"
  style={{ backgroundImage: `linear-gradient(135deg, rgba(11,90,46,0.85), rgba(14,122,60,0.45)), url(${switchBg})` }}
>
        <div className="vls-switch-top">
          <span className="vls-switch-icon"><SwitchIcon /></span>
          <button type="button" className="vls-switch-btn" onClick={onSwitch}>
            Switch →
          </button>
        </div>
        <div className="vls-switch-text">
          <h3>Switch to B2B</h3>
          <p>Manage your Opportunities &amp; Projects</p>
        </div>
      </section>
    </>
  );
}
