import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { deactivateAccount, switchRole, getMe } from '../../api/auth.js';
import '../styles/MyAccount.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';   
import ProfileInformation from './ProfileInformation';
import LanguageSettings from './LanguageSettings';
import HelpSupport from './HelpSupport';
import ContactUs from './ContactUs';
import TermsConditions from './TermsConditions';
import Disputes from './Disputes';
import DefectLiability from './DefectLiability';
import AnnualMaintenance from './AnnualMaintenance';
import { listMyPayments, listMyInvoices, downloadInvoicePdf } from '../../api/payments';

function CustomerPaymentsView({ onBack }) {
  const [tab, setTab] = useState('payments');
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      listMyPayments({ limit: 50 }).catch(() => ({ items: [] })),
      listMyInvoices({ limit: 50 }).catch(() => ({ items: [] })),
    ])
      .then(([pRes, iRes]) => {
        if (!active) return;
        setPayments(pRes?.items || []);
        setInvoices(iRes?.items || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <div className="my-account-container pi-container">
      <div className="pi-header">
        <button type="button" className="pi-back-btn" onClick={onBack} aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="pi-title">Payments &amp; Invoices</h1>
      </div>

      <div className="pi-tabs">
        <button
          type="button"
          className={`pi-tab ${tab === 'payments' ? 'active' : ''}`}
          onClick={() => setTab('payments')}
        >
          Payment History ({payments.length})
        </button>
        <button
          type="button"
          className={`pi-tab ${tab === 'invoices' ? 'active' : ''}`}
          onClick={() => setTab('invoices')}
        >
          Invoices ({invoices.length})
        </button>
      </div>

      {loading ? (
        <p className="pi-empty">Loading payment records...</p>
      ) : tab === 'payments' ? (
        payments.length === 0 ? (
          <p className="pi-empty">No payments recorded yet.</p>
        ) : (
          <div className="pi-list">
            {payments.map((p) => (
              <div key={p.id} className="pi-card">
                <div className="pi-card-info">
                  <div className="pi-card-title">
                    {p.projectCode ? `${p.projectCode} — ${p.projectTitle || 'Project Payment'}` : String(p.feeType || '').replace(/_/g, ' ').toUpperCase()}
                  </div>
                  <div className="pi-card-meta">
                    {new Date(p.createdAt).toLocaleString()} • {String(p.method || 'online').toUpperCase()} • {p.status.replace(/_/g, ' ')}
                    {p.utrReference ? ` • UTR: ${p.utrReference}` : ''}
                  </div>
                  {p.rejectReason && (
                    <div className="pi-card-error">
                      Reason: {p.rejectReason}
                    </div>
                  )}
                </div>
                <div className="pi-card-actions">
                  <strong className="pi-amount">
                    ₹{Number(p.amount || 0).toLocaleString('en-IN')}
                  </strong>
                  {p.invoiceId && (
                    <button
                      type="button"
                      className="pi-pdf-btn"
                      onClick={() => downloadInvoicePdf(p.invoiceId, `${p.invoiceNo || `invoice-${p.invoiceId}`}.pdf`)}
                    >
                      PDF
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : invoices.length === 0 ? (
        <p className="pi-empty">No invoices generated yet.</p>
      ) : (
        <div className="pi-list">
          {invoices.map((inv) => (
            <div key={inv.id} className="pi-card">
              <div className="pi-card-info">
                <div className="pi-card-title">
                  {inv.invoiceNo} {inv.projectCode ? `• ${inv.projectCode}` : ''}
                </div>
                <div className="pi-card-meta">
                  {inv.note || inv.invoiceType.replace(/_/g, ' ')} • Issued {new Date(inv.issuedAt).toLocaleDateString('en-IN')}
                  {inv.gstAmount > 0 ? ` • GST ₹${Number(inv.gstAmount).toLocaleString('en-IN')}` : ''}
                </div>
              </div>
              <div className="pi-card-actions">
                <strong className="pi-amount">
                  ₹{Number(inv.total || 0).toLocaleString('en-IN')}
                </strong>
                <button
                  type="button"
                  className="pi-pdf-btn"
                  onClick={() => downloadInvoicePdf(inv.id, `${inv.invoiceNo}.pdf`)}
                >
                  Download PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MyAccount() {
  const navigate = useNavigate();
  const { logout, setAuthUser } = useAuth();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeactivating, setIsDeactivating] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [switchingRole, setSwitchingRole] = useState(false);
  const [switchError, setSwitchError] = useState('');
  const [activeSection, setActiveSection] = useState(null);

  const handleSwitchToVendor = async () => {
    setSwitchingRole(true);
    setSwitchError('');
    try {
      await switchRole('vendor');
      const me = await getMe();
      setAuthUser(me.user, me.activeRole);
      navigate('/vendor-dashboard');
    } catch (err) {
      setSwitchError(err.message || 'Vendor account is not linked to this account.');
    } finally {
      setSwitchingRole(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (err) {
      console.error('Logout failed:', err);
      navigate('/');
    }
  };

  // If a section is active, render that section
  if (activeSection === 'profile') {
    return <ProfileInformation onBack={() => setActiveSection(null)} />;
  }

  if (activeSection === 'language') {
    return <LanguageSettings onBack={() => setActiveSection(null)} />;
  }

if (activeSection === 'help') {
  return <HelpSupport onBack={() => setActiveSection(null)} />;
}
if (activeSection === 'contact') {
  return <ContactUs onBack={() => setActiveSection(null)} />;
}
if (activeSection === 'terms') {
  return <TermsConditions onBack={() => setActiveSection(null)} />;
}
if (activeSection === 'disputes') {
  return <Disputes onBack={() => setActiveSection(null)} />;
}
if (activeSection === 'dlp') {
  return <DefectLiability onBack={() => setActiveSection(null)} />;
}
if (activeSection === 'amc') {
  return <AnnualMaintenance onBack={() => setActiveSection(null)} onNeedHelp={() => setActiveSection('help')} onNavigate={navigate} />;
}
if (activeSection === 'payments') {
  return <CustomerPaymentsView onBack={() => setActiveSection(null)} />;
}
  return (
    <div className="my-account-container">
      <h1 className="account-title">My Account</h1>

      <div className="my-account-body">
        {/* Account & Preferences Section */}
      <section className="account-section">
        <h2 className="section-title">ACCOUNT & PREFERENCES</h2>
        
        <button className="account-menu-item" onClick={() => setActiveSection('profile')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" fill="currentColor"/>
            </svg>
            <span>Profile Information</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <button className="account-menu-item" onClick={() => setActiveSection('language')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
              <path d="M12 6v6l4 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <span>Language</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

       <button className="account-menu-item" onClick={() => setActiveSection('payments')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="5" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
              <line x1="2" y1="10" x2="22" y2="10" stroke="currentColor" strokeWidth="2"/>
            </svg>
            <span>Payments &amp; Invoices</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

       <button className="account-menu-item" onClick={() => setActiveSection('disputes')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M9 11H3v2h6v-2zm0-4H3v2h6V7zm4 8v6h2v-6h-2zm-4-4H3v2h6v-2zm10 8v2h-6v-2h6zM9 7v2h12V7H9zm4 10h8v-2h-8v2z" fill="currentColor"/>
            </svg>
            <span>Disputes</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

       <button className="account-menu-item" onClick={() => setActiveSection('amc')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zM6 20V4h7v5h5v11H6z" fill="currentColor"/>
            </svg>
            <span>Annual Maintenance Contract</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

       <button className="account-menu-item" onClick={() => setActiveSection('dlp')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" fill="currentColor"/>
            </svg>
            <span>Defect Liability Period</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

       <button className="account-menu-item" onClick={() => setActiveSection('help')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z" fill="currentColor"/>
            </svg>
            <span>Help & Support</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </section>

      {/* Switch to Vendor Card */}
      <div className="vendor-switch-card">
        <div className="vendor-switch-icon">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 3L21 8L16 13M8 11L3 16L8 21M21 8H3M3 16H21" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div className="vendor-switch-content">
          <h3>Switch to Vendor</h3>
          <p>Manage your services and orders as a vendor</p>
        </div>
        <button
          type="button"
          className="vendor-switch-btn"
          onClick={handleSwitchToVendor}
          disabled={switchingRole}
        >
          {switchingRole ? 'Switching...' : 'Switch →'}
        </button>
      </div>
      {switchError && (
        <p style={{ color: '#dc2626', fontSize: '13px', margin: '6px 4px 0' }}>{switchError}</p>
      )}

      {/* Legal Section */}
      <section className="account-section">
        <h2 className="section-title">LEGAL</h2>
        
       <button className="account-menu-item" onClick={() => setActiveSection('contact')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14H4V8l8 5 8-5v10zm-8-7L4 6h16l-8 5z" fill="currentColor"/>
            </svg>
            <span>Contact Us</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

       <button className="account-menu-item" onClick={() => setActiveSection('terms')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z" fill="currentColor"/>
            </svg>
            <span>Terms & Conditions</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <button className="account-menu-item">
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" fill="currentColor"/>
            </svg>
            <span>About Us</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <button className="account-menu-item">
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z" fill="currentColor"/>
            </svg>
            <span>Privacy Policy</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <button className="account-menu-item" onClick={() => navigate('/change-password')}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" fill="currentColor"/>
            </svg>
            <span>Change Password</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <button
          className="account-menu-item"
          onClick={() => {
            setDeleteError('');
            setShowDeleteModal(true);
          }}
          style={{ color: '#dc2626' }}
        >
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" fill="currentColor"/>
            </svg>
            <span>Deactivate Account</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <button className="account-menu-item" onClick={handleLogout}>
          <div className="menu-item-content">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M17 8l-1.41 1.41L17.17 11H9v2h8.17l-1.58 1.58L17 16l4-4-4-4zM5 5h7V3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h7v-2H5V5z" fill="currentColor"/>
            </svg>
            <span>Log Out</span>
          </div>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </section>
      </div>

      {showDeleteModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              padding: '24px',
              maxWidth: '400px',
              width: '100%',
              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.15)',
            }}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: '18px', color: '#111827' }}>
              Deactivate Account
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: '14px', color: '#4b5563', lineHeight: 1.5 }}>
              Are you sure you want to deactivate your account? You will be logged out immediately.
            </p>
            {deleteError && (
              <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#dc2626' }}>{deleteError}</p>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                type="button"
                disabled={isDeactivating}
                onClick={async () => {
                  setIsDeactivating(true);
                  setDeleteError('');
                  try {
                    await deactivateAccount('deactivate');
                    await logout();
                  } catch (err) {
                    setDeleteError(err.message || 'Failed to deactivate account');
                    setIsDeactivating(false);
                  }
                }}
                style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#dc2626',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {isDeactivating ? 'Processing...' : 'Deactivate Account'}
              </button>
              <button
                type="button"
                disabled={isDeactivating}
                onClick={() => setShowDeleteModal(false)}
                style={{
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid #d1d5db',
                  background: '#ffffff',
                  color: '#374151',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
