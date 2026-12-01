import React, { useState } from 'react';
import '../../vendor/styles/VendorDashboard.css';
import '../styles/B2BDashboard.css';
import '../../vendor/styles/VendorResponsive.css';
import VendorHeader from '../../vendor/components/VendorHeader';
import VendorMessages from '../../vendor/components/VendorMessages';
import VendorNotifications from '../../vendor/components/VendorNotifications';
import VendorMyAccount from '../../vendor/components/VendorMyAccount';
import B2BLeftSidebar from './B2BLeftSidebar';
import B2BMain from './B2BMain';
import B2BMarketplace from './B2BMarketplace';
import B2BMyMarketplace from './B2BMyMarketplace';
import B2BMyProjects from './B2BMyProjects';
import B2BRightSidebar from './B2BRightSidebar';
import B2BPostChooser from './B2BPostChooser';
import B2BPostFlow from './B2BPostFlow';
import B2BSuccessScreen from './B2BSuccessScreen';
import { HourglassIcon } from './B2BIcons';
import B2BBottomNav from './B2BBottomNav'; // IMPORTANT: sabse last import (CSS order)

/* B2B dashboard layout: left sidebar | main | right sidebar */
// onSwitchToB2C: parent B2C (vendor) dashboard par wapas le jaye
export default function B2BDashboard({ onSwitchToB2C }) {
  // activeSection: dashboard | marketplace (My Market Place) | explore (Explore Marketplace)
  //                | projects | account | messages | notifications
  const [activeSection, setActiveSection] = useState('dashboard');
  const [pageKey, setPageKey] = useState(0); // My Market Place / My Projects ko list par reset karne ke liye

  // null | 'choose' | 'requirement' | 'post' | 'done-requirement' | 'done-post'
  const [postStage, setPostStage] = useState(null);

  const goDashboard = () => setActiveSection('dashboard');

  // Explore page Dashboard ka hi hissa hai, isliye nav mein Dashboard highlight rahe
  const navKey = activeSection === 'explore' ? 'dashboard' : activeSection;

  // Sidebar / bottom nav click: same section dobara dabane par list par wapas
  const handleNavigate = (key) => {
    if ((key === 'marketplace' || key === 'projects') && activeSection === key) {
      setPageKey((k) => k + 1);
    }
    setActiveSection(key);
  };

  const handleSwitchMode = (mode) => {
    if (mode === 'B2C' && onSwitchToB2C) onSwitchToB2C();
  };

  const handleSwitchCard = () => {
    if (onSwitchToB2C) onSwitchToB2C();
  };

  const handlePostRequirement = () => setPostStage('choose');

  const handlePostSubmit = (mode) => {
    // TODO: API - requirement / post submit karein
    setPostStage(mode === 'post' ? 'done-post' : 'done-requirement');
  };

  const handleAccountItem = (key) => {
    // TODO: revenue, bank, kyc, reviews, language, support, legal pages
    console.log('My Account item:', key);
  };

  const handleLogout = () => {
    // TODO: logout + redirect
  };

  // Mid section: activeSection ke hisaab se
  const renderMain = () => {
    switch (activeSection) {
      case 'marketplace':
        return <B2BMyMarketplace key={pageKey} onPostRequirement={handlePostRequirement} />;
      case 'explore':
        return <B2BMarketplace onBack={goDashboard} />;
      case 'projects':
        return <B2BMyProjects key={pageKey} />;
      case 'account':
        return (
          <VendorMyAccount
            onItemClick={handleAccountItem}
            onSwitchToCustomer={handleSwitchCard}
            onLogout={handleLogout}
          />
        );
      case 'messages':
        return <VendorMessages onBack={goDashboard} />;
      case 'notifications':
        return <VendorNotifications onGoDashboard={goDashboard} />;
      default:
        return <B2BMain onViewAllMarketplace={() => setActiveSection('explore')} />;
    }
  };

  return (
    <div className="vd-page">
      <VendorHeader
        mode="B2B"
        onSwitchMode={handleSwitchMode}
        onNotificationClick={() => setActiveSection('notifications')}
        onChatClick={() => setActiveSection('messages')}
        onProfileClick={() => setActiveSection('account')}
      />
      <div className="vd-layout">
        <aside className="vd-left">
          <B2BLeftSidebar
            activeKey={navKey}
            onNavigate={handleNavigate}
            onPostRequirement={handlePostRequirement}
            onSwitch={handleSwitchCard}
          />
        </aside>

        <main className="vd-main">{renderMain()}</main>

        <aside className="vd-right">
          <B2BRightSidebar
            onViewAllChats={() => setActiveSection('messages')}
            onOpenChat={() => setActiveSection('messages')}
          />
        </aside>
      </div>

      {/* Mobile bottom nav (<= 800px par hi dikhta hai) */}
      <B2BBottomNav activeKey={navKey} onNavigate={handleNavigate} />

      {/* Post a New Requirement flow */}
      {postStage === 'choose' && (
        <B2BPostChooser onClose={() => setPostStage(null)} onSelect={setPostStage} />
      )}

      {(postStage === 'requirement' || postStage === 'post') && (
        <B2BPostFlow
          key={postStage}
          mode={postStage}
          onClose={() => setPostStage('choose')}
          onSubmit={() => handlePostSubmit(postStage)}
        />
      )}

      {postStage === 'done-requirement' && (
        <B2BSuccessScreen
          title="Project Added Successfully"
          text="Project added successfully. Now add annual maintenance for the project."
          buttonLabel="Go Back to Dashboard"
          onClick={() => {
            setPostStage(null);
            setActiveSection('dashboard');
          }}
        />
      )}

      {postStage === 'done-post' && (
        <B2BSuccessScreen
          Icon={HourglassIcon}
          title="Your Post is Under Review"
          text="Your Post is currently under review by our admin team. Once it's approved, we'll notify you."
          buttonLabel="Go Back to All Posts"
          onClick={() => {
            setPostStage(null);
            setActiveSection('explore');
          }}
        />
      )}
    </div>
  );
}