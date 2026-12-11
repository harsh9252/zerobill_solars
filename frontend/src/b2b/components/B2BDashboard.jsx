import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { getB2bProfile, createB2bRequirement, createB2bListing, updateB2bListing } from '../../api/b2b.js';
import { getUploadUrl } from '../../api/vendor.js';
import { listChatThreads } from '../../api/chat.js';
import { getNotifications } from '../../api/notifications.js';
import { switchRole, getMe } from '../../api/auth.js';
import { useAuth } from '../../contexts/AuthContext';
import { formatTime } from '../../utils/formatters.js';

/* B2B dashboard layout: left sidebar | main | right sidebar */
// onSwitchToB2C: parent B2C (vendor) dashboard par wapas le jaye
export default function B2BDashboard({ onSwitchToB2C }) {
  const { logout, setAuthUser } = useAuth();
  const navigate = useNavigate();

  // activeSection: dashboard | marketplace (My Market Place) | explore (Explore Marketplace)
  //                | projects | account | messages | notifications
  const [activeSection, setActiveSection] = useState('dashboard');
  const [pageKey, setPageKey] = useState(0);
  const [postStage, setPostStage] = useState(null); // null | 'choose' | 'requirement' | 'post' | 'done-requirement' | 'done-post'
  const [editingPost, setEditingPost] = useState(null);
  const [submittingPost, setSubmittingPost] = useState(false);
  const [postError, setPostError] = useState('');

  const [profile, setProfile] = useState(null);
  const [chats, setChats] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [pendingOpportunity, setPendingOpportunity] = useState(null);
  const [pendingAccountView, setPendingAccountView] = useState('menu');

  const loadSidebarData = useCallback(async () => {
    const [prof, threads, notif] = await Promise.all([
      getB2bProfile().catch(() => null),
      listChatThreads().catch(() => null),
      getNotifications({ limit: 1, unreadOnly: true }).catch(() => null),
    ]);
    if (prof) setProfile(prof);
    if (threads?.items) {
      setChats(
        threads.items.slice(0, 3).map((t) => ({
          id: t.id,
          initials: t.partner?.initials || 'CU',
          name: t.partner?.name || 'Partner',
          time: formatTime(t.lastMessageAt),
          preview: t.lastMessage
            ? `${t.lastMessage.isMine ? 'You: ' : ''}${t.lastMessage.body || (t.lastMessage.attachmentName ? 'Attachment' : '')}`
            : t.projectCode
              ? `Project ${t.projectCode}`
              : 'Conversation started',
          unread: Number(t.unreadCount || 0),
          raw: t,
        }))
      );
    }
    if (notif?.pagination) {
      setUnreadNotifications(Number(notif.pagination.unreadCount || 0));
    }
  }, []);

  useEffect(() => {
    loadSidebarData();
  }, [loadSidebarData]);

  const goDashboard = () => setActiveSection('dashboard');
  const navKey = activeSection === 'explore' ? 'dashboard' : activeSection;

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

  const handlePostRequirement = () => {
    setEditingPost(null);
    setPostError('');
    setPostStage('choose');
  };

  const handleEditPost = (post) => {
    setEditingPost(post);
    setPostError('');
    setPostStage('post');
  };

  const handlePostSubmit = async (mode, formData) => {
    try {
      setSubmittingPost(true);
      setPostError('');
      if (mode === 'post') {
        if (editingPost) {
          await updateB2bListing(editingPost.id, {
            listingType: formData.type,
            title: formData.title?.trim() || undefined,
            city: formData.location.trim(),
            description: formData.notes?.trim() || '',
            imageFile: formData.files?.[0] || null,
          });
        } else {
          await createB2bListing({
            listingType: formData.type,
            title: formData.title?.trim() || `${formData.type === 'available' ? 'Available' : 'Wanted'} in ${formData.location.trim()}`,
            city: formData.location.trim(),
            description: formData.notes?.trim() || '',
            chips: [formData.type === 'available' ? 'Available Stock' : 'Requirement Wanted'],
            imageFile: formData.files?.[0] || null,
          });
        }
        setEditingPost(null);
        setPostStage('done-post');
        setPageKey((k) => k + 1);
      } else {
        await createB2bRequirement({
          title: formData.title.trim(),
          category: formData.items[0]?.product || 'Solar Equipment',
          propertyType: formData.property,
          city: formData.location.trim(),
          items: formData.items.map((it) => ({
            product: it.product,
            qty: Number(it.qty),
            unit: 'Unit',
          })),
          notes: formData.notes?.trim() || '',
          files: formData.files || [],
        });
        setPostStage('done-requirement');
        setPageKey((k) => k + 1);
      }
    } catch (err) {
      setPostError(err.message || 'Failed to submit');
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleSwitchToCustomer = async () => {
    try {
      await switchRole('customer');
      const me = await getMe();
      setAuthUser(me.user, me.activeRole);
      navigate('/customer-dashboard');
    } catch {
      if (onSwitchToB2C) onSwitchToB2C();
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const renderMain = () => {
    switch (activeSection) {
      case 'marketplace':
        return (
          <B2BMyMarketplace
            key={pageKey}
            initialOpportunity={pendingOpportunity}
            onClearInitialOpportunity={() => setPendingOpportunity(null)}
            onPostRequirement={handlePostRequirement}
            onOpenChat={() => setActiveSection('messages')}
            onOpenProjects={() => setActiveSection('projects')}
            onNeedHelp={() => {
              setPendingAccountView('support');
              setActiveSection('account');
            }}
          />
        );
      case 'explore':
        return (
          <B2BMarketplace
            key={pageKey}
            onBack={goDashboard}
            onEditPost={handleEditPost}
          />
        );
      case 'projects':
        return (
          <B2BMyProjects
            key={pageKey}
            onCheckRevenue={() => {
              setPendingAccountView('revenue');
              setActiveSection('account');
            }}
          />
        );
      case 'account':
        return (
          <VendorMyAccount
            initialView={pendingAccountView}
            onClearInitialView={() => setPendingAccountView('menu')}
            onSwitchToCustomer={handleSwitchToCustomer}
            onLogout={handleLogout}
            onProfileUpdated={() => loadSidebarData()}
            onGoHome={goDashboard}
            onNeedHelp={() => setPendingAccountView('support')}
          />
        );
      case 'messages':
        return <VendorMessages onBack={goDashboard} onGoDashboard={goDashboard} />;
      case 'notifications':
        return <VendorNotifications onGoDashboard={goDashboard} onUnreadChange={setUnreadNotifications} />;
      default:
        return (
          <B2BMain
            key={pageKey}
            onViewAllMarketplace={() => setActiveSection('explore')}
            onViewAllOpportunities={() => setActiveSection('marketplace')}
            onEditPost={handleEditPost}
            onOpenOpportunity={(item, startWithBid) => {
              setPendingOpportunity({ ...item, startWithBid });
              setActiveSection('marketplace');
            }}
          />
        );
    }
  };

  return (
    <div className="vd-page">
      <VendorHeader
        mode="B2B"
        avatar={profile?.logoPath ? getUploadUrl(profile.logoPath) : ''}
        notificationCount={unreadNotifications}
        onSwitchMode={handleSwitchMode}
        onNotificationClick={() => setActiveSection('notifications')}
        onChatClick={() => setActiveSection('messages')}
        onProfileClick={() => setActiveSection('account')}
      />
      <div className="vd-layout">
        <aside className="vd-left">
          <B2BLeftSidebar
            activeKey={navKey}
            profile={profile}
            onNavigate={handleNavigate}
            onPostRequirement={handlePostRequirement}
            onSwitch={handleSwitchCard}
          />
        </aside>

        <main className="vd-main">{renderMain()}</main>

        <aside className="vd-right">
          <B2BRightSidebar
            chats={chats}
            onViewAllChats={() => setActiveSection('messages')}
            onOpenChat={() => setActiveSection('messages')}
          />
        </aside>
      </div>

      <B2BBottomNav activeKey={navKey} onNavigate={handleNavigate} />

      {postStage === 'choose' && (
        <B2BPostChooser onClose={() => setPostStage(null)} onSelect={(type) => setPostStage(type)} />
      )}
      {(postStage === 'requirement' || postStage === 'post') && (
        <B2BPostFlow
          mode={postStage}
          initialPost={postStage === 'post' ? editingPost : null}
          submitting={submittingPost}
          serverError={postError}
          onClose={() => { setPostStage(null); setEditingPost(null); }}
          onSubmit={(data) => handlePostSubmit(postStage, data)}
        />
      )}
      {postStage === 'done-requirement' && (
        <B2BSuccessScreen
          Icon={HourglassIcon}
          title="Requirement Posted"
          text="Your B2B requirement is live. Verified suppliers can now review and submit competitive bids."
          buttonLabel="Back to Home"
          onClick={() => {
            setPostStage(null);
            setActiveSection('marketplace');
          }}
        />
      )}
      {postStage === 'done-post' && (
        <B2BSuccessScreen
          title="Post Published Successfully"
          text="Your listing is now live on the B2B marketplace board."
          buttonLabel="Back to Home"
          onClick={() => {
            setPostStage(null);
            setActiveSection('explore');
          }}
        />
      )}
    </div>
  );
}
