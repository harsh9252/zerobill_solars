import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/DashboardSidebar.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';   
function formatInrCompact(val) {
  const n = Number(val || 0);
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export default function DashboardSidebar({ activeView, setActiveView, summary = null }) {
  const navigate = useNavigate();
  const savedYear = formatInrCompact(summary?.savings?.savedThisYear ?? 0);
  const co2Saved = `${Number(summary?.savings?.co2SavedTonnes ?? 0)} t`;
  const saved25 = formatInrCompact(summary?.savings?.saved25Years ?? 0);

  return (
    <aside className="sidebar">
      {/* Menu */}
      <nav className="sidebar-menu">
        <button
          className={`menu-item ${activeView === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveView('dashboard')}
        >
          {/* Dashboard: rounded pentagon + small dash */}
          <svg
            className="menu-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path d="M12 2.8 20.6 9l-3.3 10.2H6.7L3.4 9 12 2.8z" />
            <path d="M10.2 14.2h3.6" />
          </svg>
          <span className="menu-text">Dashboard</span>
        </button>

        <button
          className={`menu-item ${activeView === 'my-projects' ? 'active' : ''}`}
          onClick={() => setActiveView('my-projects')}
        >
          {/* My Projects: briefcase with two vertical lines */}
          <svg
            className="menu-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <rect x="3" y="7" width="18" height="13" rx="3" />
            <path d="M9 7V5.8A1.8 1.8 0 0 1 10.8 4h2.4A1.8 1.8 0 0 1 15 5.8V7" />
            <path d="M8.5 7v13" />
            <path d="M15.5 7v13" />
          </svg>
          <span className="menu-text">My Projects</span>
        </button>

        <button
          className={`menu-item ${activeView === 'my-account' ? 'active' : ''}`}
          onClick={() => setActiveView('my-account')}
        >
          {/* My Account: person outline */}
          <svg
            className="menu-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="3.6" />
            <path d="M5 20.5c0-3.9 3.1-6.2 7-6.2s7 2.3 7 6.2" />
          </svg>
          <span className="menu-text">My Account</span>
        </button>
      </nav>

      {/* Stats */}
      <div className="stats-section">
        {/* Coin */}
        <div className="stat-card">
          <span className="stat-icon">
            <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <circle cx="24" cy="24" r="22" fill="#F7B53A" />
              <circle cx="24" cy="24" r="17" fill="#FFD36B" stroke="#E69A14" strokeWidth="2" />
              <text x="24" y="31" textAnchor="middle" fontSize="20" fontWeight="700" fill="#B87400" fontFamily="Manrope, sans-serif">₹</text>
            </svg>
          </span>
          <p className="stat-value">{savedYear}</p>
          <p className="stat-label">Saved this year</p>
        </div>

        {/* Leaf */}
        <div className="stat-card">
          <span className="stat-icon">
            <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M8 38C8 20 20 8 40 8c0 20-12 32-30 32" fill="#3FA34D" />
              <path d="M8 40C14 30 22 22 34 14" stroke="#2B7A36" strokeWidth="2" strokeLinecap="round" fill="none" />
              <path d="M6 42L14 34" stroke="#2B7A36" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </span>
          <p className="stat-value">{co2Saved}</p>
          <p className="stat-label">CO₂ Saved</p>
        </div>

        {/* Wallet */}
        <div className="stat-card">
          <span className="stat-icon">
            <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <circle cx="30" cy="12" r="6" fill="#F7B53A" />
              <circle cx="22" cy="10" r="5" fill="#FFD36B" />
              <rect x="5" y="14" width="38" height="28" rx="6" fill="#D9833E" />
              <rect x="5" y="14" width="38" height="10" rx="5" fill="#E9A05E" />
              <rect x="28" y="26" width="15" height="10" rx="4" fill="#B86A2A" />
              <circle cx="34" cy="31" r="2" fill="#FFD36B" />
            </svg>
          </span>
          <p className="stat-value">{saved25}</p>
          <p className="stat-label">Saved in 25 yrs</p>
        </div>
      </div>

      {/* Post Button */}
      <button className="post-requirement-btn" onClick={() => navigate('/post-requirement')}>
        <span>+</span> Post a New Requirement
      </button>
    </aside>
  );
}