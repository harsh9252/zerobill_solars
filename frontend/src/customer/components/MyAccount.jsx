import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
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
    <div className="my-account-container">
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
        <button
          type="button"
          onClick={onBack}
          style={{
            border: '1px solid #e5e7eb',
            background: '#fff',
            borderRadius: '10px',
            padding: '8px 12px',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          ← Back
        </button>
        <h1 className="account-title" style={{ margin: 0 }}>Payments &amp; Invoices</h1>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button
          type="button"
          onClick={() => setTab('payments')}
          style={{
            padding: '8px 16px',
            borderRadius: '20px',
            border: tab === 'payments' ? '1.5px solid #007E3E' : '1px solid #e5e7eb',
            background: tab === 'payments' ? '#F0FDF4' : '#fff',
            color: tab === 'payments' ? '#007E3E' : '#374151',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Payment History ({payments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('invoices')}
          style={{
            padding: '8px 16px',
            borderRadius: '20px',
            border: tab === 'invoices' ? '1.5px solid #007E3E' : '1px solid #e5e7eb',
            background: tab === 'invoices' ? '#F0FDF4' : '#fff',
            color: tab === 'invoices' ? '#007E3E' : '#374151',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Invoices ({invoices.length})
        </button>
      </div>

      {loading ? (
        <p style={{ color: '#6b7280' }}>Loading payment records...</p>
      ) : tab === 'payments' ? (
        payments.length === 0 ? (
          <p style={{ color: '#6b7280' }}>No payments recorded yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {payments.map((p) => (
              <div
                key={p.id}
                style={{
                  background: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: '#111827' }}>
                    {p.projectCode ? `${p.projectCode} — ${p.projectTitle || 'Project Payment'}` : String(p.feeType || '').replace(/_/g, ' ').toUpperCase()}
                  </div>
                  <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
                    {new Date(p.createdAt).toLocaleString()} • {String(p.method || 'online').toUpperCase()} • {p.status.replace(/_/g, ' ')}
                    {p.utrReference ? ` • UTR: ${p.utrReference}` : ''}
                  </div>
                  {p.rejectReason && (
                    <div style={{ fontSize: '12px', color: '#dc2626', marginTop: '4px' }}>
                      Reason: {p.rejectReason}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <strong style={{ fontSize: '15px', color: '#007E3E' }}>
                    ₹{Number(p.amount || 0).toLocaleString('en-IN')}
                  </strong>
                  {p.invoiceId && (
                    <button
                      type="button"
                      onClick={() => downloadInvoicePdf(p.invoiceId, `${p.invoiceNo || `invoice-${p.invoiceId}`}.pdf`)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '20px',
                        border: '1px solid #007E3E',
                        background: '#F0FDF4',
                        color: '#007E3E',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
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
        <p style={{ color: '#6b7280' }}>No invoices generated yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {invoices.map((inv) => (
            <div
              key={inv.id}
              style={{
                background: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                padding: '14px 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '14px', color: '#111827' }}>
                  {inv.invoiceNo} {inv.projectCode ? `• ${inv.projectCode}` : ''}
                </div>
                <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
                  {inv.note || inv.invoiceType.replace(/_/g, ' ')} • Issued {new Date(inv.issuedAt).toLocaleDateString('en-IN')}
                  {inv.gstAmount > 0 ? ` • GST ₹${Number(inv.gstAmount).toLocaleString('en-IN')}` : ''}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <strong style={{ fontSize: '15px', color: '#111827' }}>
                  ₹{Number(inv.total || 0).toLocaleString('en-IN')}
                </strong>
                <button
                  type="button"
                  onClick={() => downloadInvoicePdf(inv.id, `${inv.invoiceNo}.pdf`)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '20px',
                    border: '1px solid #007E3E',
                    background: '#F0FDF4',
                    color: '#007E3E',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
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
  const { logout } = useAuth();
  const [activeSection, setActiveSection] = useState(null);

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
  return <AnnualMaintenance onBack={() => setActiveSection(null)} onNeedHelp={() => setActiveSection('help')} />;
}
if (activeSection === 'payments') {
  return <CustomerPaymentsView onBack={() => setActiveSection(null)} />;
}
  return (
    <div className="my-account-container">
      <h1 className="account-title">My Account</h1>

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
        <button className="vendor-switch-btn">Switch →</button>
      </div>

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
  );
}
