import React from 'react';
import '../../vendor/styles/VendorLeftSidebar.css';
import '../styles/B2BDashboard.css';
import '../../vendor/styles/VendorResponsive.css';
import switchBg from '../../vendor/images/leftSidebar/1.jpg';
import {
  HomeIcon, StoreIcon, FileIcon, UserIcon,
  SwitchIcon, StarIcon, PlusIcon,
} from './B2BIcons';

/* ---------- Data (API se aayega) ---------- */
const company = {
  initials: 'ST',
  name: 'SolarTech Solutions',
  rating: 4.8,
  reviews: 126,
  exp: 8,
};

const navItems = [
  { key: 'dashboard', label: 'Dashboard', Icon: HomeIcon },
  { key: 'marketplace', label: 'My Market Place', Icon: StoreIcon },
  { key: 'projects', label: 'My Projects', Icon: FileIcon },
  { key: 'account', label: 'My Account', Icon: UserIcon },
];

/* ---------- Component ---------- */
export default function B2BLeftSidebar({ activeKey = 'dashboard', onNavigate, onPostRequirement, onSwitch }) {
  return (
    <>
      {/* Profile */}
      <section className="vls-card vls-profile">
        <span className="vls-avatar">{company.initials}</span>
        <div className="vls-profile-info">
          <h2 className="vls-name">{company.name}</h2>
          <p className="vls-meta">
            <span className="vls-star"><StarIcon /></span>
            {company.rating} ({company.reviews}) • {company.exp} yrs exp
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

      {/* Post a New Requirement */}
      <button type="button" className="b2b-post-btn" onClick={onPostRequirement}>
        <span className="b2b-post-icon"><PlusIcon /></span>
        Post a New Requirement
      </button>

      {/* Switch to B2C */}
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
          <h3>Switch to B2C</h3>
          <p>Manage your Opportunities &amp; Projects</p>
        </div>
      </section>
    </>
  );
}
