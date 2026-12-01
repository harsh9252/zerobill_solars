import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../../services/api';
import '../styles/VendorDashboard.css';
import '../styles/VendorResponsive.css';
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

/* Vendor dashboard layout: left sidebar | main | right sidebar */
export default function VendorDashboard() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [mode, setMode] = useState('B2C'); // 'B2C' | 'B2B'

  // Load user state and sync dynamically
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}'); } catch { return {}; }
  });

  useEffect(() => {
    const syncUser = () => {
      try { setUser(JSON.parse(localStorage.getItem('user') || '{}')); } catch {}
    };
    window.addEventListener('storage', syncUser);
    window.addEventListener('userProfileUpdated', syncUser);

    authApi.getMe().then((res) => {
      if (res?.data?.user) {
        setUser(res.data.user);
        const local = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({ ...local, ...res.data.user }));
      }
    }).catch(console.error);

    return () => {
      window.removeEventListener('storage', syncUser);
      window.removeEventListener('userProfileUpdated', syncUser);
    };
  }, []);

  const getInitials = () => {
    const name = user.company_name || user.full_name || '';
    if (!name) return '';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const handleNavigate = (key) => setActiveSection(key);

  // Header dropdown (m = 'B2C' | 'B2B') aur left sidebar ka "Switch →" dono yahin aate hain
  const handleSwitch = (m) => {
    // Header se mode milta hai, sidebar se kuch nahi milta (tab B2B par jao)
    setMode(typeof m === 'string' ? m : 'B2B');
    setActiveSection('dashboard');
  };

  const handleSwitchToCustomer = () => {
    // TODO: Customer mode par switch karein
  };

  const handleAccountItem = (key) => {
    // TODO: revenue, bank, kyc, dlp, reviews, language, support, legal pages
    console.log('My Account item:', key);
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch (e) {
      console.error('Logout error:', e);
    } finally {
      localStorage.clear();
      navigate('/');
    }
  };

  const goDashboard = () => setActiveSection('dashboard');

  // B2B mode: poora B2B dashboard dikhao, wapas B2C ke liye callback do
  if (mode === 'B2B') {
    return <B2BDashboard onSwitchToB2C={() => handleSwitch('B2C')} />;
  }

  // Mid section: activeSection ke hisaab se
  const renderMain = () => {
    switch (activeSection) {
      case 'opportunities':
        return <VendorOpportunities onGoDashboard={goDashboard} />;
      case 'projects':
        return <VendorProjects />;
      case 'account':
        return (
          <VendorMyAccount
            onItemClick={handleAccountItem}
            onSwitchToCustomer={handleSwitchToCustomer}
            onLogout={handleLogout}
          />
        );
      case 'messages':
        return <VendorMessages onBack={goDashboard} onGoDashboard={goDashboard} />;
      case 'notifications':
        return <VendorNotifications onGoDashboard={goDashboard} />;
      default:
        return <VendorMain />;
    }
  };

  return (
    <div className="vd-page">
      <VendorHeader
        mode={mode}
        onSwitchMode={handleSwitch}
        onNotificationClick={() => setActiveSection('notifications')}
        onChatClick={() => setActiveSection('messages')}
        onProfileClick={() => setActiveSection('account')}
        avatar={user.avatar_url || ''}
        avatarInitials={getInitials()}
      />
      <div className="vd-layout">
        <aside className="vd-left">
          <VendorLeftSidebar
            activeKey={activeSection}
            onNavigate={handleNavigate}
            onSwitch={() => handleSwitch('B2B')}
          />
        </aside>

        <main className="vd-main">{renderMain()}</main>

        <aside className="vd-right">
          <VendorRightSidebar
            onViewAllChats={() => setActiveSection('messages')}
            onOpenChat={() => setActiveSection('messages')}
          />
        </aside>
      </div>

      {/* Mobile bottom nav (<= 800px par hi dikhta hai) */}
      <VendorBottomNav activeKey={activeSection} onNavigate={handleNavigate} />
    </div>
  );
}