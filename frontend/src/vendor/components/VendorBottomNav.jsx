import React from 'react';
import '../styles/VendorBottomNav.css';

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

/* key = VendorDashboard ke activeSection ki value */
const TABS = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
        <path d="M9.5 20v-6h5v6" />
      </svg>
    ),
  },
  {
    key: 'opportunities',
    label: 'All Opportunities',
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18" />
      </svg>
    ),
  },
  {
    key: 'projects',
    label: 'My Projects',
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <path d="M7 3h7l4 4v14H7V3z" />
        <path d="M10 12h5M10 16h5" />
      </svg>
    ),
  },
  {
    key: 'messages',
    label: 'Chat',
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <path d="M5 4h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-4.5 4v-4H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />
      </svg>
    ),
  },
  {
    key: 'account',
    label: 'My Account',
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c1-3.5 4-5.5 8-5.5s7 2 8 5.5" />
      </svg>
    ),
  },
];

/* Mobile floating bottom nav (CSS se sirf <= 800px par dikhta hai) */
export default function VendorBottomNav({ activeKey = 'dashboard', onNavigate }) {
  return (
    <nav className="vbn" aria-label="Main navigation">
      {TABS.map((t) => (
        <button
          key={t.key}
          type="button"
          className={`vbn-item ${activeKey === t.key ? 'active' : ''}`}
          aria-label={t.label}
          aria-current={activeKey === t.key ? 'page' : undefined}
          onClick={() => onNavigate && onNavigate(t.key)}
        >
          {t.icon}
        </button>
      ))}
    </nav>
  );
}