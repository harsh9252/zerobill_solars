import React, { useState, useEffect, useCallback } from 'react';
import '../styles/VendorDashboard.css';
import '../styles/VendorResponsive.css';
import Spinner from '../../components/Spinner.jsx';
import VendorLeftSidebar from './VendorLeftSidebar';
import VendorHeader from './VendorHeader';
import VendorMain from './VendorMain';
import VendorRightSidebar from './VendorRightSidebar';
import VendorOpportunities from './VendorOpportunities';
import VendorProjects from './VendorProjects';
import VendorMessages from './VendorMessages';
import VendorNotifications from './VendorNotifications';
import VendorMyAccount from './VendorMyAccount';
import B2BDashboard from '../../b2b/components/B2BDashboard';
import VendorBottomNav from './VendorBottomNav'; // IMPORTANT: sabse last import (CSS order)
import Toast from '../../admin/components/Toast.jsx';
import { getProfile, getDashboardSummary, getUploadUrl } from '../../api/vendor.js';
import { getNotifications } from '../../api/notifications.js';
import { switchRole, getMe } from '../../api/auth.js';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

/* Vendor dashboard layout: left sidebar | main | right sidebar */
export default function VendorDashboard() {
  const { logout, setAuthUser } = useAuth();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [pendingChatTarget, setPendingChatTarget] = useState(null);
  const [mode, setMode] = useState('B2C'); // 'B2C' | 'B2B'
  const [toast, setToast] = useState({ message: '', type: 'error' });
  const [vendorAvatar, setVendorAvatar] = useState('');
  const [vendorProfile, setVendorProfile] = useState(null);
  const [vendorSummary, setVendorSummary] = useState(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [vendorKyc, setVendorKyc] = useState({ status: null, remarks: '' });
  const [profileLoading, setProfileLoading] = useState(true);
  const [pendingReviewItem, setPendingReviewItem] = useState(null);
  const [pendingAccountView, setPendingAccountView] = useState('menu');

  // Load vendor profile (avatar + kyc status), dashboard summary & unread notification count on mount
  useEffect(() => {
    Promise.all([
      getProfile(),
      getDashboardSummary().catch(() => null),
      getNotifications({ limit: 1, unreadOnly: true }).catch(() => null),
    ])
      .then(([profile, summary, notifData]) => {
        if (profile) {
          setVendorProfile(profile);
          if (profile.logo_path) {
            setVendorAvatar(getUploadUrl(profile.logo_path));
          }
          setVendorKyc({ status: profile.kyc_status || 'draft', remarks: profile.kyc_remarks || '' });
          if (profile.kyc_status && profile.kyc_status !== 'approved') {
            setActiveSection('account');
          }
        }
        if (summary) setVendorSummary(summary);
        if (notifData?.pagination) {
          setUnreadNotifications(Number(notifData.pagination.unreadCount || 0));
        }
      })
      .catch((err) => console.error('Failed to load vendor profile:', err))
      .finally(() => setProfileLoading(false));
  }, []);

  const handleNavigate = (key) => setActiveSection(key);

  const isApproved = vendorKyc.status === 'approved';

  // Header dropdown (m = 'B2C' | 'B2B') aur left sidebar ka "Switch →" dono yahin aate hain
  const handleSwitch = (m) => {
    const nextMode = typeof m === 'string' ? m : 'B2B';
    if (nextMode === 'B2B' && !isApproved) {
      setActiveSection('account');
      return;
    }
    setMode(nextMode);
    setActiveSection('dashboard');
  };

  const handleSwitchToCustomer = async () => {
    try {
      await switchRole('customer');
      const me = await getMe();
      setAuthUser(me.user, me.activeRole);
      navigate('/customer-dashboard');
    } catch (err) {
      setToast({
        message: err.message || 'Customer account is not linked to this phone number.',
        type: 'error',
      });
    }
  };

  const handleAccountItem = (key) => {
    console.log('My Account item:', key);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleProfileUpdated = useCallback((data) => {
    if (data) setVendorProfile(data);
    if (data?.logo_path) setVendorAvatar(getUploadUrl(data.logo_path));
    if (data?.kyc_status) {
      setVendorKyc({ status: data.kyc_status, remarks: data.kyc_remarks || '' });
    }
  }, []);

  const goDashboard = () => setActiveSection('dashboard');

  // B2B mode: only allow approved vendors
  if (mode === 'B2B' && isApproved) {
    return <B2BDashboard onSwitchToB2C={() => handleSwitch('B2C')} />;
  }

  const renderKycGate = () => (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '16px', padding: '28px', textAlign: 'center' }}>
      <h2 style={{ margin: '0 0 8px', color: '#111827' }}>KYC Verification Required</h2>
      <p style={{ margin: '0 0 16px', color: '#4b5563', fontSize: '14px' }}>
        {vendorKyc.status === 'submitted' || vendorKyc.status === 'under_review'
          ? 'Your KYC is under review. Bidding & opportunities unlock once an admin approves your account.'
          : vendorKyc.status === 'correction_requested'
            ? `Corrections requested: ${vendorKyc.remarks || 'Please update your KYC documents.'}`
            : vendorKyc.status === 'rejected'
              ? `KYC rejected: ${vendorKyc.remarks || 'Please review remarks and resubmit.'}`
              : vendorKyc.status === 'suspended'
                ? `Your vendor account is suspended. ${vendorKyc.remarks || 'Please contact support.'}`
                : 'Complete and submit your KYC documents to access bidding and opportunities.'}
      </p>
      <button
        type="button"
        onClick={() => setActiveSection('account')}
        style={{ padding: '10px 20px', borderRadius: '10px', border: 'none', background: '#007E3E', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
      >
        Go to My Account →
      </button>
    </div>
  );

  // Mid section: activeSection ke hisaab se (only approved vendors reach bidding screens)
  const renderMain = () => {
    if (profileLoading) {
      return <Spinner label="Loading..." />;
    }

    switch (activeSection) {
      case 'opportunities':
        return isApproved ? (
          <VendorOpportunities
            onGoDashboard={goDashboard}
            initialSelected={pendingReviewItem}
            onClearInitialSelected={() => setPendingReviewItem(null)}
          />
        ) : renderKycGate();
      case 'projects':
        return (
          <VendorProjects
            onOpenChat={() => setActiveSection('messages')}
            onNeedHelp={() => {
              setPendingAccountView('support');
              setActiveSection('account');
            }}
          />
        );
      case 'account':
        return (
          <VendorMyAccount
            initialView={pendingAccountView}
            onClearInitialView={() => setPendingAccountView('menu')}
            onItemClick={handleAccountItem}
            onSwitchToCustomer={handleSwitchToCustomer}
            onLogout={handleLogout}
            onProfileUpdated={handleProfileUpdated}
            onGoHome={goDashboard}
            onNeedHelp={() => setPendingAccountView('support')}
            onSubmitBid={(savedItem) => {
              setPendingReviewItem({
                requirementId: savedItem.id,
                id: savedItem.id,
                kind: savedItem.type === 'om' ? 'amc' : 'jobs',
                isSaved: true,
                startWithBid: true,
              });
              setActiveSection('opportunities');
            }}
            onViewBidDetails={(savedItem) => {
              setPendingReviewItem({
                requirementId: savedItem.id,
                id: savedItem.id,
                kind: savedItem.type === 'om' ? 'amc' : 'jobs',
                isSaved: true,
                startWithBid: false,
              });
              setActiveSection('opportunities');
            }}
          />
        );
      case 'messages':
        return (
          <VendorMessages
            onBack={() => {
              setPendingChatTarget(null);
              goDashboard();
            }}
            onGoDashboard={() => {
              setPendingChatTarget(null);
              goDashboard();
            }}
            initialChatId={pendingChatTarget?.threadId || null}
            initialProjectCode={pendingChatTarget?.projectCode || null}
          />
        );
      case 'notifications':
        return (
          <VendorNotifications
            onGoDashboard={goDashboard}
            onUnreadChange={setUnreadNotifications}
            onOpenNotification={(n) => {
              const rawKey = n?.raw?.template_key || n?.template_key;
              let rawData = n?.data ?? n?.raw?.data;
              if (typeof rawData === 'string') {
                try { rawData = JSON.parse(rawData); } catch { rawData = {}; }
              }
              const data = rawData || {};
              if (rawKey === 'chat.new_message' || data?.threadId) {
                setPendingChatTarget({
                  threadId: data.threadId ? Number(data.threadId) : null,
                  projectCode: data.projectCode || data.projectId || null,
                });
                setActiveSection('messages');
              }
            }}
          />
        );
      default:
        return isApproved ? (
          <VendorMain
            onViewAll={(section) => {
              if (section === 'dlp') {
                setPendingAccountView('dlp');
                setActiveSection('account');
              } else {
                setActiveSection('opportunities');
              }
            }}
            onOpenOpportunity={(item, startWithBid) => {
              setPendingReviewItem({
                requirementId: item.requirementId || item.id,
                id: item.id,
                kind: item.kind || 'jobs',
                startWithBid: Boolean(startWithBid),
              });
              setActiveSection('opportunities');
            }}
            onOpenDlp={() => {
              setPendingAccountView('dlp');
              setActiveSection('account');
            }}
          />
        ) : renderKycGate();
    }
  };

  return (
    <div className="vd-page">
      <VendorHeader
        mode={mode}
        avatar={vendorAvatar}
        notificationCount={unreadNotifications}
        onSwitchMode={handleSwitch}
        onNotificationClick={() => setActiveSection('notifications')}
        onChatClick={() => {
          setPendingChatTarget(null);
          setActiveSection('messages');
        }}
        onProfileClick={() => setActiveSection('account')}
      />
      
      <div className="vd-layout">
        <aside className="vd-left">
          <VendorLeftSidebar
            activeKey={activeSection}
            onNavigate={handleNavigate}
            onSwitch={() => handleSwitch('B2B')}
            isApproved={isApproved}
            vendorProfile={vendorProfile}
            summary={vendorSummary}
          />
        </aside>

        <main className="vd-main">{renderMain()}</main>

        <aside className="vd-right">
          <VendorRightSidebar
            onViewAllChats={() => setActiveSection('messages')}
            onOpenChat={() => setActiveSection('messages')}
            summary={vendorSummary}
          />
        </aside>
      </div>

      {/* Mobile bottom nav (<= 800px par hi dikhta hai) */}
      <VendorBottomNav activeKey={activeSection} onNavigate={handleNavigate} />

      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'error' })}
      />
    </div>
  );
}