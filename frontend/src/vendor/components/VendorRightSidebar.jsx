import React, { useState, useEffect } from 'react';
import { listChatThreads } from '../../api/chat.js';
import '../styles/VendorRightSidebar.css';
import '../styles/VendorResponsive.css';

/* ---------- Icons ---------- */
const ChevronRightIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const StarOutlineIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L3 9.7l6.2-.9L12 3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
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

/* ---------- Component ---------- */
export default function VendorRightSidebar({ onViewAllChats, onOpenChat, summary = null }) {
  const [chats, setChats] = useState([]);

  useEffect(() => {
    let active = true;
    listChatThreads()
      .then((res) => {
        if (!active) return;
        const list = (res?.items || []).slice(0, 3).map((t) => ({
          id: t.id,
          initials: t.partner?.initials || 'CU',
          name: t.partner?.name || 'Customer',
          time: formatChatTime(t.lastMessageAt),
          preview: t.lastMessage
            ? `${t.lastMessage.isMine ? 'You: ' : ''}${t.lastMessage.body || (t.lastMessage.attachmentName ? 'Attachment' : '')}`
            : t.projectCode
              ? `Project ${t.projectCode}`
              : 'Conversation started',
          unread: Number(t.unreadCount || 0),
          raw: t,
        }));
        setChats(list);
      })
      .catch(() => {
        if (active) setChats([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleViewAllChats = () => {
    if (onViewAllChats) onViewAllChats();
  };

  const handleOpenChat = (chat) => {
    if (onOpenChat) onOpenChat(chat);
    else if (onViewAllChats) onViewAllChats();
  };

  const ratingScore = Number(summary?.rating || 0).toFixed(1);
  const reviewCount = Number(summary?.ratingCount || 0);
  const completedProjects = Number(summary?.completedProjects || 0);
  const wonBids = Number(summary?.wonBids || 0);
  const totalBids = Number(summary?.totalBids || 0);
  const winRatePct = Number(summary?.winRatePct ?? (totalBids > 0 ? Math.round((wonBids / totalBids) * 100) : 0));
  const satisfactionPct = Number(summary?.customerSatisfactionPct ?? (Number(summary?.rating || 0) > 0 ? Math.round((Number(summary.rating) / 5) * 100) : 0));

  const ratingStats = [
    { label: 'COMPLETED PROJECTS', value: String(completedProjects) },
    { label: 'SUCCESSFUL BIDS', value: `${wonBids}/${totalBids}` },
    { label: 'OVERALL WIN RATE', value: `${winRatePct}%` },
    { label: 'CUSTOMER SATISF.', value: `${satisfactionPct}%` },
  ];

  return (
    <>
      {/* Chats */}
      <section className="vrs-card">
        <div className="vrs-head">
          <h2 className="vrs-title">Chats</h2>
          <button type="button" className="vrs-view-all" onClick={handleViewAllChats}>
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
                      <span className="vrs-chat-time">{c.time}</span>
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

      {/* Overall rating */}
      <section className="vrs-card vrs-rating">
        <div className="vrs-rating-top">
          <div>
            <p className="vrs-rating-label">Overall Rating</p>
            <p className="vrs-rating-score">
              {ratingScore}<span>/5</span>
            </p>
          </div>
          <span className="vrs-reviews-pill">
            <span className="vrs-reviews-icon"><StarOutlineIcon /></span>
            {reviewCount} REVIEWS
          </span>
        </div>

        <div className="vrs-stats">
          {ratingStats.map((s) => (
            <div key={s.label} className="vrs-stat">
              <span className="vrs-stat-label">{s.label}</span>
              <b className="vrs-stat-value">{s.value}</b>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
