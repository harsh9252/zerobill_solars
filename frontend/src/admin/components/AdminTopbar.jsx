import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../contexts/AdminAuthContext.jsx';
import { clearAuthTokens, getAccessToken } from '../../api/client.js';
import '../styles/AdminTopbar.css';

const svg = {
  width: 17,
  height: 17,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.9,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

const QUICK_ROUTES = [
  { label: 'Dashboard', keywords: ['dashboard', 'overview', 'home', 'stats'], path: '/admin/dashboard', perm: 'dashboard.view' },
  { label: 'Requirements Queue', keywords: ['requirements', 'leads', 'path b', 'requests'], path: '/admin/requirements', perm: 'requirements.review' },
  { label: 'Bids Verification', keywords: ['bids', 'proposals', 'quotes'], path: '/admin/bids', perm: 'bids.verify' },
  { label: 'Vendors & KYC', keywords: ['vendors', 'kyc', 'installers', 'companies'], path: '/admin/vendors', perm: 'vendors.kyc.review' },
  { label: 'Customers', keywords: ['customers', 'users', 'buyers'], path: '/admin/customers', perm: 'customers.manage' },
  { label: 'Admin Users', keywords: ['admin', 'staff', 'team'], path: '/admin/admin-users', perm: 'roles.manage' },
  { label: 'Roles & Permissions', keywords: ['roles', 'permissions', 'rbac'], path: '/admin/roles', perm: 'roles.manage' },
  { label: 'Platform Config', keywords: ['config', 'settings', 'fees'], path: '/admin/config', perm: 'config.manage' },
  { label: 'Banners', keywords: ['banners', 'announcements'], path: '/admin/banners', perm: 'config.manage' },
  { label: 'Audit Logs', keywords: ['audit', 'logs', 'activity', 'history'], path: '/admin/audit-logs', perm: 'audit.view' },
];

function getTokenInfo() {
  try {
    const token = getAccessToken();
    if (!token) return { roleLabel: '', email: '' };
    const part = token.split('.')[1];
    if (!part) return { roleLabel: '', email: '' };
    const payload = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
    const roleLabel = payload?.role
      ? String(payload.role)
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
      : '';
    return { roleLabel, email: payload?.user?.email || '' };
  } catch {
    return { roleLabel: '', email: '' };
  }
}

export default function AdminTopbar({
  title = 'Admin',
  mobileNavOpen = false,
  onToggleNav,
}) {
  const navigate = useNavigate();
  const { adminUser, hasPermission } = useAdminAuth();
  const { roleLabel, email: tokenEmail } = getTokenInfo();
  const displayEmail = adminUser?.email || tokenEmail;
  const displayName = displayEmail ? displayEmail.split('@')[0] : 'Admin';
  const initials = displayEmail ? displayEmail.slice(0, 2).toUpperCase() : 'AD';

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const onOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const filteredRoutes = QUICK_ROUTES.filter((r) => {
    if (r.perm && !hasPermission(r.perm)) return false;
    const q = query.trim().toLowerCase();
    if (!q) return false;
    return (
      r.label.toLowerCase().includes(q) ||
      r.keywords.some((k) => k.includes(q))
    );
  });

  const handleLogout = () => {
    clearAuthTokens();
    navigate('/admin/login');
  };

  return (
    <header className="admin-topbar">
      <div className="admin-topbar-left">
        {onToggleNav && (
          <button
            type="button"
            className="admin-topbar-menu-btn"
            onClick={onToggleNav}
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileNavOpen}
            aria-controls="admin-sidebar-nav"
          >
            <svg {...svg}>
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        )}

        <h1 className="admin-topbar-title">{title}</h1>

        <div className="admin-topbar-search" ref={searchRef}>
          <span className="admin-topbar-search__icon" aria-hidden="true">
            <svg {...svg} width={15} height={15}>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            placeholder="Jump to module (vendors, bids, users, logs...)"
            aria-label="Quick navigation search"
            className="admin-topbar-search__input"
          />
          {searchFocused && query.trim() && (
            <div className="admin-topbar-search__results" role="listbox">
              {filteredRoutes.length === 0 ? (
                <div className="admin-topbar-search__empty">No matching module</div>
              ) : (
                filteredRoutes.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    className="admin-topbar-search__item"
                    onClick={() => {
                      navigate(item.path);
                      setQuery('');
                      setSearchFocused(false);
                    }}
                  >
                    <span>{item.label}</span>
                    <small>{item.path}</small>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="admin-topbar-right">
        {hasPermission('requirements.review') && (
          <button
            type="button"
            className="admin-topbar-icon-btn"
            onClick={() => navigate('/admin/requirements')}
            title="Requirements Queue"
            aria-label="Go to Requirements Queue"
          >
            <svg {...svg}>
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.7 21a2 2 0 0 1-3.4 0" />
            </svg>
          </button>
        )}

        <div className="admin-topbar-profile" ref={userMenuRef}>
          <button
            type="button"
            className="admin-topbar-user-btn"
            onClick={() => setUserMenuOpen((v) => !v)}
            aria-expanded={userMenuOpen}
            aria-haspopup="menu"
          >
            <span className="admin-topbar-avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="admin-topbar-user-name">{displayName}</span>
            <svg {...svg} width={14} height={14} className="admin-topbar-chevron">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          {userMenuOpen && (
            <div className="admin-topbar-dropdown" role="menu">
              <div className="admin-topbar-dropdown__head">
                <strong>{displayEmail || 'Administrator'}</strong>
                {roleLabel && <span>{roleLabel}</span>}
              </div>
              <button
                type="button"
                role="menuitem"
                className="admin-topbar-dropdown__logout"
                onClick={handleLogout}
              >
                <svg {...svg} width={15} height={15}>
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <path d="m16 17 5-5-5-5M21 12H9" />
                </svg>
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
