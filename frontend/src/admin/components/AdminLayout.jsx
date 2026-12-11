import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import AdminSidebar from './AdminSidebar.jsx';
import AdminTopbar from './AdminTopbar.jsx';
import '../styles/AdminLayout.css';

export default function AdminLayout({ title, children }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const location = useLocation();

  // Close mobile drawer when navigating to a new route
  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname, location.search]);

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen]);

  return (
    <div className={`admin-layout${mobileNavOpen ? ' is-nav-open' : ''}`}>
      <AdminSidebar
        mobileOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
      />

      {mobileNavOpen && (
        <div
          className="admin-sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      <div className="admin-layout-main">
        <AdminTopbar
          title={title}
          mobileNavOpen={mobileNavOpen}
          onToggleNav={() => setMobileNavOpen((prev) => !prev)}
        />
        <main className="admin-layout-content">
          <div className="admin-layout-container">{children}</div>
        </main>
      </div>
    </div>
  );
}
