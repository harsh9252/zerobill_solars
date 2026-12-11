import React, { useState, useEffect, useCallback } from 'react';
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../../api/notifications.js';
import { formatRelativeTime } from '../../utils/formatters.js';
import '../styles/VendorNotifications.css';
import '../styles/VendorResponsive.css';

/* ---------- Icons ---------- */
const DoubleCheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M2 13l4 4 8-9M10 15l2 2 9-10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const tabs = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
];

function formatNotifType(templateKey) {
  if (!templateKey) return 'UPDATE';
  return String(templateKey).replace(/[._]/g, ' ').toUpperCase();
}

/* ---------- Component ---------- */
export default function VendorNotifications({ onOpenNotification, onUnreadChange }) {
  const [items, setItems] = useState([]);
  const [tab, setTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getNotifications({ limit: 50 });
      const list = (res?.notifications || []).map((n) => ({
        id: n.id,
        type: formatNotifType(n.template_key),
        time: formatRelativeTime(n.created_at),
        title: n.title || 'Notification',
        text: n.body || '',
        unread: !n.read_at,
        data: n.data,
        raw: n,
      }));
      setItems(list);
      if (onUnreadChange) {
        onUnreadChange(Number(res?.pagination?.unreadCount ?? list.filter((x) => x.unread).length));
      }
    } catch (err) {
      setError(err.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [onUnreadChange]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const hasUnread = items.some((n) => n.unread);
  const visible = tab === 'unread' ? items.filter((n) => n.unread) : items;

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((list) => list.map((n) => ({ ...n, unread: false })));
      if (onUnreadChange) onUnreadChange(0);
    } catch (err) {
      setError(err.message || 'Failed to mark all as read');
    }
  };

  const handleOpen = async (n) => {
    if (n.unread) {
      try {
        await markNotificationRead(n.id);
        setItems((list) => {
          const next = list.map((x) => (x.id === n.id ? { ...x, unread: false } : x));
          if (onUnreadChange) onUnreadChange(next.filter((x) => x.unread).length);
          return next;
        });
      } catch {
        // ignore mark-read failure while still navigating
      }
    }
    if (onOpenNotification) onOpenNotification(n);
  };

  return (
    <section className="vnt">
      <div className="vnt-head">
        <h2 className="vnt-title">Notifications</h2>
        <button type="button" className="vnt-mark" onClick={handleMarkAll} disabled={!hasUnread || loading}>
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

        {loading && <p className="vnt-empty">Loading notifications...</p>}
        {!loading && error && (
          <p className="vnt-empty" style={{ color: '#dc2626' }}>
            {error}{' '}
            <button type="button" onClick={loadNotifications} style={{ border: 'none', background: 'none', color: '#007E3E', textDecoration: 'underline', cursor: 'pointer' }}>
              Retry
            </button>
          </p>
        )}
        {!loading && !error && visible.length === 0 && <p className="vnt-empty">No notifications</p>}

        {!loading && !error && (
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
        )}
      </div>
    </section>
  );
}
