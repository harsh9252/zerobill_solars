import React, { useState, useEffect } from 'react';
import { getBanners, filterVisibleBanners } from '../../api/public.js';
import BannerCard from './BannerCard.jsx';
import '../../vendor/styles/VendorRightSidebar.css';
import '../styles/DashboardRightSidebar.css';
import '../styles/Responsive.css';
import '../styles/CustomerTheme.css';

const ChevronRightIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function formatChatTime(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function DashboardRightSidebar({
  onViewAllChats,
  onOpenChat,
  activeProject = null,
  nextDueMilestone = null,
  recentChats = [],
  onOpenProject,
}) {
  const [visibleBanners, setVisibleBanners] = useState([]);
  const [bannersLoading, setBannersLoading] = useState(true);

  useEffect(() => {
    const loadBanners = async () => {
      try {
        setBannersLoading(true);
        const fetchedBanners = await getBanners('dashboard');
        const visible = filterVisibleBanners(fetchedBanners);
        setVisibleBanners(visible);
      } catch (err) {
        console.error('Failed to load banners:', err);
      } finally {
        setBannersLoading(false);
      }
    };

    loadBanners();
  }, []);

  const handleBannerDismiss = (bannerId) => {
    setVisibleBanners((prev) => prev.filter((b) => b.id !== bannerId));
  };

  const handleOpenChat = (chat) => {
    if (onOpenChat) onOpenChat(chat);
    else if (onViewAllChats) onViewAllChats();
  };

  const chats = Array.isArray(recentChats) ? recentChats : [];
  const milestoneTitle = nextDueMilestone?.projectTitle || activeProject?.name || 'No active project';
  const milestoneSpecs = nextDueMilestone
    ? [
        nextDueMilestone.capacityKw ? `${nextDueMilestone.capacityKw} kW` : null,
        nextDueMilestone.propertyType ? nextDueMilestone.propertyType : null,
        nextDueMilestone.projectCode,
      ]
        .filter(Boolean)
        .join(' • ')
    : activeProject?.specs || 'Start a requirement to track milestones';
  const progressPct = nextDueMilestone?.progressPct ?? activeProject?.progress ?? 0;
  const totalAmount = nextDueMilestone?.totalAmount ?? activeProject?.raw?.totalAmount ?? 0;
  const dueAmount = nextDueMilestone?.amount ?? null;
  const milestoneStatus = nextDueMilestone?.status || activeProject?.status || '—';
  const hasProject = Boolean(activeProject || nextDueMilestone);

  return (
    <aside className="right-sidebar">
      {/* Banners Section (from API) */}
      {!bannersLoading && visibleBanners.length > 0 && (
        <section className="banners-section">
          <div className="banners-list">
            {visibleBanners.map((banner) => (
              <BannerCard
                key={banner.id}
                banner={banner}
                onDismiss={handleBannerDismiss}
                compact={true}
              />
            ))}
          </div>
        </section>
      )}

      {/* Chats Section (real data) */}
      <section className="vrs-card">
        <div className="vrs-head">
          <h2 className="vrs-title">Chats</h2>
          <button type="button" className="vrs-view-all" onClick={onViewAllChats}>
            View all <span className="vrs-view-all-icon"><ChevronRightIcon /></span>
          </button>
        </div>

        {chats.length === 0 ? (
          <p style={{ margin: '10px 15px 4px', fontSize: '13px', color: '#6b7280' }}>
            No conversations yet.
          </p>
        ) : (
          <ul className="vrs-chat-list">
            {chats.map((c) => (
              <li key={c.id}>
                <button type="button" className="vrs-chat" onClick={() => handleOpenChat(c)}>
                  <span className="vrs-chat-avatar">{c.initials}</span>
                  <span className="vrs-chat-body">
                    <span className="vrs-chat-row">
                      <span className="vrs-chat-name">{c.name}</span>
                      <span className="vrs-chat-time">{c.time || formatChatTime(c.lastMessageAt)}</span>
                    </span>
                    <span className="vrs-chat-row">
                      <span className="vrs-chat-preview">{c.preview}</span>
                      {c.unread > 0 && <span className="vrs-chat-unread">{c.unread}</span>}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Milestone Section */}
      <div className="milestone-section">
        <div className="section-header">
          <h3 className="section-title">MILESTONE</h3>
          {activeProject && (
            <a
              href="#projects"
              className="view-all"
              onClick={(e) => {
                e.preventDefault();
                if (onOpenProject && activeProject) onOpenProject(activeProject);
              }}
            >
              View All
            </a>
          )}
        </div>
        <div className="milestone-card">
          <div className="milestone-header">
            <div className="milestone-icon">
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="milestone-info">
              <h3 className="milestone-name">{milestoneTitle}</h3>
              <p className="milestone-specs">{milestoneSpecs}</p>
            </div>
          </div>

          {/* Progress */}
          <div className="milestone-progress">
            <div className="milestone-progress-row">
              <span className="milestone-label">{`${progressPct}% Completed`}</span>
              <span className="milestone-value">
                {totalAmount ? `₹${Number(totalAmount).toLocaleString('en-IN')}` : '₹0'}
              </span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progressPct}%` }}></div>
            </div>
          </div>

          {/* Steps */}
          <div className="milestone-steps">
            <div className="step">
              <span className="step-label">
                {nextDueMilestone ? `Next: ${nextDueMilestone.title}` : 'Next Payment'}
              </span>
              <span className="step-badge pending">{milestoneStatus}</span>
            </div>
          </div>

          {/* Due Amount Box */}
          <div className="due-amount-box">
            <p className="due-label">{dueAmount !== null ? 'Due Amount' : 'Project Code'}</p>
            <p className="due-value">
              {dueAmount !== null
                ? `₹${Number(dueAmount).toLocaleString('en-IN')}`
                : activeProject?.projectCode || '—'}
            </p>
            <button
              type="button"
              className="pay-btn"
              disabled={!hasProject}
              onClick={() => {
                if (onOpenProject && activeProject) onOpenProject(activeProject);
              }}
            >
              {dueAmount !== null ? 'Pay Now' : hasProject ? 'View Project' : 'No Due Payment'}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
