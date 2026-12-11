import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../../contexts/AdminAuthContext.jsx';
import { getAdminRequirementsSummary, getAdminBidsSummary, getAdminPaymentsSummary } from '../../api/admin.js';
import leafLogo from '../../assets/leaf.png';
import '../styles/AdminSidebar.css';

const svgProps = {
  width: 17,
  height: 17,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

const NavIcon = {
  dashboard: (
    <svg {...svgProps}>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  ),
  requirements: (
    <svg {...svgProps}>
      <path d="M13 3 5 13h6l-1 8 8-10h-6l1-8Z" />
    </svg>
  ),
  bids: (
    <svg {...svgProps}>
      <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" />
      <circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  ),
  projects: (
    <svg {...svgProps}>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
      <path d="m9 13 2 2 4-4" />
    </svg>
  ),
  vendors: (
    <svg {...svgProps}>
      <path d="M4 21V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v15" />
      <path d="M16 10h2a2 2 0 0 1 2 2v9M2 21h20M8 8h4M8 12h4M8 16h4" />
    </svg>
  ),
  customers: (
    <svg {...svgProps}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  ),
  adminUsers: (
    <svg {...svgProps}>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5" />
      <path d="M16.5 6.5a2.8 2.8 0 0 1 0 5M19 15c1.8.6 3 2.2 3 5" />
    </svg>
  ),
  roles: (
    <svg {...svgProps}>
      <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
      <path d="m9.5 12 1.8 1.8 3.5-3.6" />
    </svg>
  ),
  config: (
    <svg {...svgProps}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.72 0-1.25.4-1.51 1Z" />
    </svg>
  ),
  banners: (
    <svg {...svgProps}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m8 14 3-3 4 4 2-2 4 4" />
      <circle cx="8.5" cy="9.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  milestones: (
    <svg {...svgProps}>
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 12h6M9 16h4" />
    </svg>
  ),
  learnMore: (
    <svg {...svgProps}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
    </svg>
  ),
  cms: (
    <svg {...svgProps}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" />
    </svg>
  ),
  notifications: (
    <svg {...svgProps}>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  ),
  audit: (
    <svg {...svgProps}>
      <path d="M12 8v4l3 2" />
      <circle cx="12" cy="12" r="9" />
    </svg>
  ),
  payments: (
    <svg {...svgProps}>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20" />
    </svg>
  ),
  settlements: (
    <svg {...svgProps}>
      <path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4z" />
      <path d="M4 7a2 2 0 0 1 2-2h10M16 14h.01" />
    </svg>
  ),
  ledger: (
    <svg {...svgProps}>
      <path d="M3 20h18M7 16v-4M12 16V8M17 16v-6" />
    </svg>
  ),
  issues: (
    <svg {...svgProps}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4M12 16h.01" />
    </svg>
  ),
  support: (
    <svg {...svgProps}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
  close: (
    <svg {...svgProps} width={18} height={18}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  ),
};

const MENU_GROUPS = [
  {
    heading: 'Operations',
    items: [
      { label: 'Dashboard', path: '/admin/dashboard', permission: 'dashboard.view', icon: NavIcon.dashboard },
      { label: 'Requirements', path: '/admin/requirements', permission: 'requirements.review', icon: NavIcon.requirements, badgeKey: 'newRequirements' },
      { label: 'Bids Verification', path: '/admin/bids', permission: 'bids.verify', icon: NavIcon.bids, badgeKey: 'pendingBids' },
      { label: 'Projects', path: '/admin/projects', permission: 'projects.manage', icon: NavIcon.projects },
      { label: 'DLP Monitoring', path: '/admin/dlp', permission: 'dlp.manage', icon: NavIcon.roles },
      { label: 'AMC / O&M', path: '/admin/amc', permission: 'dlp.manage', icon: NavIcon.milestones },
      { label: 'Background Jobs', path: '/admin/jobs', permission: 'dlp.manage', icon: NavIcon.audit },
      { label: 'Issues & Disputes', path: '/admin/issues', permission: 'issues.manage', icon: NavIcon.issues },
      { label: 'Support Tickets', path: '/admin/support-tickets', permission: 'issues.manage', icon: NavIcon.support },
      { label: 'Vendors & KYC', path: '/admin/vendors', permission: 'vendors.kyc.review', icon: NavIcon.vendors },
      { label: 'Customers', path: '/admin/customers', permission: 'customers.manage', icon: NavIcon.customers },
    ],
  },
  {
    heading: 'Finance',
    items: [
      { label: 'Payments & Proofs', path: '/admin/payments', permission: 'payments.verify', icon: NavIcon.payments, badgeKey: 'pendingProofs' },
      { label: 'Settlements & Wallets', path: '/admin/settlements', permission: 'settlements.release', icon: NavIcon.settlements },
      { label: 'Ledger & GST', path: '/admin/finance-ledger', permission: 'payments.verify', icon: NavIcon.ledger },
      { label: 'Reports & Exports', path: '/admin/reports', permission: 'reports.view', icon: NavIcon.cms },
    ],
  },
  {
    heading: 'Access & Security',
    items: [
      { label: 'Admin Users', path: '/admin/admin-users', permission: 'roles.manage', icon: NavIcon.adminUsers },
      { label: 'Roles & Permissions', path: '/admin/roles', permission: 'roles.manage', icon: NavIcon.roles },
      { label: 'Audit Logs', path: '/admin/audit-logs', permission: 'audit.view', icon: NavIcon.audit },
    ],
  },
  {
    heading: 'Platform Setup',
    items: [
      { label: 'Platform Config', path: '/admin/config', permission: 'config.manage', icon: NavIcon.config },
      { label: 'Banners', path: '/admin/banners', permission: 'config.manage', icon: NavIcon.banners },
      { label: 'Milestones', path: '/admin/milestones', permission: 'config.manage', icon: NavIcon.milestones },
      { label: 'Learn More', path: '/admin/learn-more', permission: 'config.manage', icon: NavIcon.learnMore },
      { label: 'CMS Pages', path: '/admin/cms', permission: 'config.manage', icon: NavIcon.cms },
      { label: 'Notifications', path: '/admin/notifications', permission: 'config.manage', icon: NavIcon.notifications },
    ],
  },
];

export default function AdminSidebar({ mobileOpen = false, onClose }) {
  const location = useLocation();
  const { hasPermission, isLoading } = useAdminAuth();
  const [newReqCount, setNewReqCount] = useState(0);
  const [pendingBidsCount, setPendingBidsCount] = useState(0);
  const [pendingProofsCount, setPendingProofsCount] = useState(0);
  const navRef = React.useRef(null);

  // Save scroll position continuously
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const saveScroll = () => {
      localStorage.setItem('admin-sidebar-scroll', nav.scrollTop.toString());
    };

    nav.addEventListener('scroll', saveScroll, { passive: true });
    return () => nav.removeEventListener('scroll', saveScroll);
  }, []);

  // Restore scroll position on mount and after navigation
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;

    const savedScroll = localStorage.getItem('admin-sidebar-scroll');
    if (savedScroll) {
      const scrollPos = parseInt(savedScroll, 10);
      
      // Restore immediately
      nav.scrollTop = scrollPos;
      
      // Also restore after a short delay to handle async rendering
      const timeoutId = setTimeout(() => {
        if (nav) nav.scrollTop = scrollPos;
      }, 50);

      return () => clearTimeout(timeoutId);
    }
  }, [location.pathname, isLoading]);

  useEffect(() => {
    if (isLoading) return undefined;
    let active = true;
    if (hasPermission('requirements.review')) {
      getAdminRequirementsSummary()
        .then((s) => {
          if (active) setNewReqCount(Number(s?.newCount || 0));
        })
        .catch(() => {});
    }
    if (hasPermission('bids.verify')) {
      getAdminBidsSummary()
        .then((s) => {
          if (active) setPendingBidsCount(Number(s?.pendingCount || 0));
        })
        .catch(() => {});
    }
    if (hasPermission('payments.verify')) {
      getAdminPaymentsSummary()
        .then((s) => {
          if (active) setPendingProofsCount(Number(s?.proofSubmittedCount || 0));
        })
        .catch(() => {});
    }
    return () => { active = false; };
  }, [isLoading, hasPermission, location.pathname]);

  const visibleGroups = MENU_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.permission || hasPermission(item.permission)),
  })).filter((group) => group.items.length > 0);

  return (
    <aside
      id="admin-sidebar-nav"
      className={`admin-sidebar${mobileOpen ? ' is-open' : ''}`}
      aria-label="Admin Navigation"
    >
      <div className="admin-sidebar-header">
        <Link to="/admin/dashboard" className="admin-sidebar-brand" onClick={onClose}>
          <span className="admin-sidebar-logo">
            <img src={leafLogo} alt="Zero Bills" />
          </span>
          <span className="admin-sidebar-brand-text">
            <strong>
              ZERO <span>BILLS</span>
            </strong>
            <small>SOLAR MARKETPLACE</small>
          </span>
        </Link>

        <button
          type="button"
          className="admin-sidebar-close"
          onClick={onClose}
          aria-label="Close navigation menu"
        >
          {NavIcon.close}
        </button>
      </div>

      <nav className="admin-sidebar-nav" ref={navRef}>
        {isLoading ? (
          <p className="admin-sidebar-status">Loading navigation…</p>
        ) : visibleGroups.length === 0 ? (
          <p className="admin-sidebar-status">No menu items available</p>
        ) : (
          visibleGroups.map((group) => (
            <div key={group.heading} className="admin-sidebar-group">
              <div className="admin-sidebar-group-title">{group.heading}</div>
              {group.items.map((item) => {
                const badgeCount =
                  item.badgeKey === 'newRequirements'
                    ? newReqCount
                    : item.badgeKey === 'pendingBids'
                      ? pendingBidsCount
                      : item.badgeKey === 'pendingProofs'
                        ? pendingProofsCount
                        : 0;
                const isActive = location.pathname.startsWith(item.path);

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={onClose}
                    className={`admin-sidebar-item${isActive ? ' active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className="admin-sidebar-icon">{item.icon}</span>
                    <span className="admin-sidebar-label">{item.label}</span>
                    {badgeCount > 0 && (
                      <span className="admin-sidebar-badge">{badgeCount}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))
        )}
      </nav>

      <div className="admin-sidebar-promo">
        <div className="admin-sidebar-promo__icon" aria-hidden="true">
          <img src={leafLogo} alt="" />
        </div>
        <strong>Go Green, Save More</strong>
        <p>A cleaner tomorrow with solar energy.</p>
        <Link
          to={hasPermission('config.manage') ? '/admin/learn-more' : '/admin/dashboard'}
          className="admin-sidebar-promo__btn"
          onClick={onClose}
        >
          Learn More →
        </Link>
      </div>
    </aside>
  );
}
