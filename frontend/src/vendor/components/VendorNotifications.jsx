import React, { useState } from 'react';
import '../styles/VendorNotifications.css';
import '../styles/VendorResponsive.css';
/* ---------- Icons ---------- */
const DoubleCheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 13l4 4 8-9M10 15l2 2 9-10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ---------- Data (API se aayega) ---------- */
const notificationsData = [
  { id: 1, type: 'BID RECEIVED', time: '2m ago', title: 'Apex Power Ltd. submitted a bid', text: 'A new bid of ₹4,20,000 has been placed on your Solar Array - 10 kW project.', unread: true },
  { id: 2, type: 'MILESTONE COMPLETED', time: '1h ago', title: 'Milestone 1 Approved!', text: 'Site engineering plans and safety clearances for Battery Storage 5kW were approved.', unread: true },
  { id: 3, type: 'PAYMENT REMINDER', time: '4h ago', title: 'Milestone 2 payment due soon', text: 'Due amount of ₹1,08,000 for Material Delivery is scheduled for payment in 3 days.', unread: true },
  { id: 4, type: 'PAYMENT REMINDER', time: '4h ago', title: 'Milestone 2 payment due soon', text: 'Due amount of ₹1,08,000 for Material Delivery is scheduled for payment in 3 days.', unread: false },
  { id: 5, type: 'SOLAR EDUCATION', time: '1d ago', title: 'Eco-Tip: Peak Solar Hours', text: 'Run high-energy appliances between 11 AM - 3 PM to maximize your immediate generation savings.', unread: false },
];

const tabs = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
];

/* ---------- Component ---------- */
export default function VendorNotifications({ onOpenNotification }) {
  const [items, setItems] = useState(notificationsData);
  const [tab, setTab] = useState('all');

  const hasUnread = items.some((n) => n.unread);
  const visible = tab === 'unread' ? items.filter((n) => n.unread) : items;

  const handleMarkAll = () => {
    // TODO: API - saari notifications read karein
    setItems((list) => list.map((n) => ({ ...n, unread: false })));
  };

  const handleOpen = (n) => {
    // TODO: API - notification read mark karein
    setItems((list) => list.map((x) => (x.id === n.id ? { ...x, unread: false } : x)));
    if (onOpenNotification) onOpenNotification(n);
  };

  return (
    <section className="vnt">
      <div className="vnt-head">
        <h2 className="vnt-title">Notifications</h2>
        <button type="button" className="vnt-mark" onClick={handleMarkAll} disabled={!hasUnread}>
          <span className="vnt-mark-icon"><DoubleCheckIcon /></span>
          Mark all as read
        </button>
      </div>

      <div className="vnt-body">
        <div className="vnt-tabs">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`vnt-tab ${tab === t.key ? 'active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {visible.length === 0 && <p className="vnt-empty">No notifications</p>}

        <ul className="vnt-list">
          {visible.map((n) => (
            <li key={n.id}>
              <button type="button" className="vnt-card" onClick={() => handleOpen(n)}>
                <span className="vnt-card-top">
                  <span className="vnt-type">{n.type}</span>
                  <span className="vnt-meta">
                    <span className="vnt-time">{n.time}</span>
                    {n.unread && <span className="vnt-dot" />}
                  </span>
                </span>
                <b className="vnt-card-title">{n.title}</b>
                <span className="vnt-card-text">{n.text}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
