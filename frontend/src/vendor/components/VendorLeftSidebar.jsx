import React from 'react';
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

const navItems = [
  { key: 'dashboard', label: 'Dashboard', Icon: HomeIcon },
  { key: 'opportunities', label: 'All Opportunities', Icon: BriefcaseIcon, requiresApproval: true },
  { key: 'projects', label: 'My Projects', Icon: FileIcon },
  { key: 'account', label: 'My Account', Icon: UserIcon },
];

/* ---------- Component ---------- */
export default function VendorLeftSidebar({
  activeKey = 'dashboard',
  onNavigate,
  onSwitch,
  isApproved = true,
  vendorProfile = null,
  summary = null,
}) {
  const displayName = vendorProfile?.company_name || 'Vendor Account';
  const displayInitials = vendorProfile?.initials || (displayName ? displayName.slice(0, 2).toUpperCase() : 'ZB');
  const displayRating = vendorProfile?.rating_avg !== undefined ? Number(vendorProfile.rating_avg || 0).toFixed(1) : Number(summary?.rating || 0).toFixed(1);
  const displayReviews = vendorProfile?.rating_count ?? summary?.ratingCount ?? 0;
  const displayExp = vendorProfile?.experience_years ?? 0;
  const displayRevenue = `₹${Number(summary?.totalEarnings || 0).toLocaleString('en-IN')}`;
  const displayPending = Number(summary?.pendingPayments || 0);
  const displayOpenBids = String(summary?.openBids ?? 0).padStart(2, '0');
  const displayActiveJobs = String(summary?.activeProjects ?? 0).padStart(2, '0');
  const displayDlp = String(summary?.dlpRequests ?? 0).padStart(2, '0');

  return (
    <>
      {/* Profile */}
      <section className="vls-card vls-profile">
        <span className="vls-avatar">{displayInitials}</span>
        <div className="vls-profile-info">
          <h2 className="vls-name">{displayName}</h2>
          <p className="vls-meta">
            <span className="vls-star"><StarIcon /></span>
            {displayRating} ({displayReviews}) • {displayExp} yrs exp
          </p>
        </div>
      </section>

      {/* Nav */}
      <nav className="vls-card vls-nav">
        {navItems.map(({ key, label, Icon, requiresApproval }) => {
          const locked = requiresApproval && !isApproved;
          return (
            <button
              key={key}
              type="button"
              className={`vls-nav-item ${activeKey === key ? 'active' : ''}`}
              style={locked ? { opacity: 0.55 } : undefined}
              title={locked ? 'KYC approval required to view opportunities' : undefined}
              onClick={() => onNavigate && onNavigate(locked ? 'account' : key)}
            >
              <span className="vls-nav-icon"><Icon /></span>
              {label}{locked ? ' 🔒' : ''}
            </button>
          );
        })}
      </nav>

      {/* Revenue */}
      <section className="vls-card vls-revenue">
        <p className="vls-revenue-label">
          <span className="vls-revenue-icon"><WalletIcon /></span>
          TOTAL REVENUE
        </p>
        <h3 className="vls-revenue-amount">{displayRevenue}</h3>
        {displayPending > 0 && (
          <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#B45309', fontWeight: 600 }}>
            Pending Release: ₹{displayPending.toLocaleString('en-IN')}
          </p>
        )}
        <div className="vls-revenue-divider" />
        <div className="vls-stats">
          <div className="vls-stat">
            <b className="green">{displayOpenBids}</b>
            <span>OPEN BIDS</span>
          </div>
          <div className="vls-stat">
            <b className="green">{displayActiveJobs}</b>
            <span>ACTIVE JOBS</span>
          </div>
          <div className="vls-stat">
            <b className="amber">{displayDlp}</b>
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
          <button
            type="button"
            className="vls-switch-btn"
            disabled={!isApproved}
            style={!isApproved ? { opacity: 0.6, cursor: 'not-allowed' } : undefined}
            title={!isApproved ? 'KYC approval required for B2B mode' : undefined}
            onClick={onSwitch}
          >
            {isApproved ? 'Switch →' : 'KYC Locked'}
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
