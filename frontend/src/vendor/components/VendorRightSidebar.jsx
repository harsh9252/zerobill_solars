import React from 'react';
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

/* ---------- Data (API se aayega) ---------- */
const chats = [
  { id: 1, initials: 'GP', name: 'Green Power India', time: '12:25 PM', preview: 'You: Our team can visit on wednesday...', unread: 1 },
  { id: 2, initials: 'BS', name: 'BrightSolar Co.', time: '09:25 AM', preview: 'You: Follow-up meeting on Tuesday...', unread: 2 },
  { id: 3, initials: 'DS', name: 'DuraSteel Inc.', time: '07:25 AM', preview: 'Proposal review scheduled for Monday...', unread: 0 },
];

const rating = {
  score: '4.8',
  outOf: '5',
  reviews: 126,
  stats: [
    { label: 'COMPLETED PROJECTS', value: '24' },
    { label: 'SUCCESSFUL BIDS', value: '18/32' },
    { label: 'OVERALL WIN RATE', value: '56%' },
    { label: 'CUSTOMER SATISF.', value: '94%' },
  ],
};

/* ---------- Component ---------- */
// onViewAllChats: parent Messages page khole
// onOpenChat(chat): (optional) kisi ek chat ko seedha kholne ke liye
export default function VendorRightSidebar({ onViewAllChats, onOpenChat }) {
  const handleViewAllChats = () => {
    if (onViewAllChats) onViewAllChats();
  };

  const handleOpenChat = (chat) => {
    if (onOpenChat) onOpenChat(chat);
    else if (onViewAllChats) onViewAllChats();
  };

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
      </section>

      {/* Overall rating */}
      <section className="vrs-card vrs-rating">
        <div className="vrs-rating-top">
          <div>
            <p className="vrs-rating-label">Overall Rating</p>
            <p className="vrs-rating-score">
              {rating.score}<span>/{rating.outOf}</span>
            </p>
          </div>
          <span className="vrs-reviews-pill">
            <span className="vrs-reviews-icon"><StarOutlineIcon /></span>
            {rating.reviews} REVIEWS
          </span>
        </div>

        <div className="vrs-stats">
          {rating.stats.map((s) => (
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