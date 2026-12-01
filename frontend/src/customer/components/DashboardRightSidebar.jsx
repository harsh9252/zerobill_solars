import React from 'react';
import '../../vendor/styles/VendorRightSidebar.css';
import '../styles/DashboardRightSidebar.css';
import '../styles/Responsive.css';
import '../styles/CustomerTheme.css';

const ChevronRightIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ---------- Data (API se aayega) ---------- */
const chats = [
  { id: 1, initials: 'GP', name: 'Green Power India', time: '12:25 PM', preview: 'You: Our team can visit on wednesday...', unread: 1 },
  { id: 2, initials: 'BS', name: 'BrightSolar Co.', time: '09:25 AM', preview: 'You: Follow-up meeting on Tuesday...', unread: 2 },
  { id: 3, initials: 'DS', name: 'DuraSteel Inc.', time: '07:25 AM', preview: 'Proposal review scheduled for Monday...', unread: 0 },
];

// onViewAllChats: Messages page khole
// onOpenChat(chat): (optional) ek chat seedha kholne ke liye
export default function DashboardRightSidebar({ onViewAllChats, onOpenChat }) {
  const handleOpenChat = (chat) => {
    if (onOpenChat) onOpenChat(chat);
    else if (onViewAllChats) onViewAllChats();
  };

  return (
    <aside className="right-sidebar">
      {/* Chats Section (vendor jaisa) */}
      <section className="vrs-card">
        <div className="vrs-head">
          <h2 className="vrs-title">Chats</h2>
          <button type="button" className="vrs-view-all" onClick={onViewAllChats}>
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

      {/* Milestone Section */}
      <div className="milestone-section">
        <div className="section-header">
          <h3 className="section-title">MILESTONE</h3>
          <a href="#" className="view-all">View All</a>
        </div>
        <div className="milestone-card">
          <div className="milestone-header">
            <div className="milestone-icon">
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="milestone-info">
              <h3 className="milestone-name">Solar Array - 10 kW</h3>
              <p className="milestone-specs">5 kW • Residential • Chandigarh</p>
            </div>
          </div>

          {/* Progress */}
          <div className="milestone-progress">
            <div className="milestone-progress-row">
              <span className="milestone-label">60% Completed</span>
              <span className="milestone-value">₹3.80 L paid</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: '60%' }}></div>
            </div>
          </div>

          {/* Steps */}
          <div className="milestone-steps">
            <div className="step">
              <span className="step-label">Next Payment</span>
              <span className="step-badge pending">Pending</span>
            </div>
          </div>

          {/* Due Amount Box */}
          <div className="due-amount-box">
            <p className="due-label">Due Amount</p>
            <p className="due-value">₹2,40,000</p>
            <button className="pay-btn">Pay Now</button>
          </div>
        </div>
      </div>
    </aside>
  );
}