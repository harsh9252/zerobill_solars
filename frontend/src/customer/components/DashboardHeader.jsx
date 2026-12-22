import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import LanguageSelector from '../../components/LanguageSelector';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { getProfile } from '../../api/customer.js';
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../../api/notifications.js';
import { fetchAuthorizedFileUrl } from '../../api/client.js';
import { formatRelativeTime } from '../../utils/formatters.js';
import '../styles/DashboardHeader.css';
import '../styles/Responsive.css';
import '../styles/CustomerTheme.css';
import logo from '../../assets/logo-2.png';

export default function DashboardHeader({ onChatClick, onMyAccountClick, onNotificationClick }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [profile, setProfile] = useState(null);
  const [avatarBlobUrl, setAvatarBlobUrl] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    let activeBlob = null;
    const loadInitial = async () => {
      try {
        const [data, notifData] = await Promise.all([
          getProfile().catch(() => null),
          getNotifications({ limit: 8 }).catch(() => null),
        ]);
        if (data) {
          setProfile(data);
          if (data.user?.avatarPath) {
            try {
              const avatarUrl = getAvatarUrl(data.user.avatarPath);
              const blobUrl = await fetchAuthorizedFileUrl(avatarUrl);
              activeBlob = blobUrl;
              setAvatarBlobUrl(blobUrl);
            } catch {
              // Fall back to initials if avatar file is missing (e.g. 404)
            }
          }
        }
        if (notifData) {
          setNotifications(notifData.notifications || []);
          setUnreadCount(Number(notifData.pagination?.unreadCount || 0));
        }
      } catch (err) {
        console.error('Failed to load header data:', err);
      }
    };

    loadInitial();
    return () => {
      if (activeBlob) URL.revokeObjectURL(activeBlob);
    };
  }, []);

  useEffect(() => {
    const closeOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifMenu(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    const closeEsc = (e) => {
      if (e.key === 'Escape') {
        setShowNotifMenu(false);
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', closeOutside);
    document.addEventListener('keydown', closeEsc);
    return () => {
      document.removeEventListener('mousedown', closeOutside);
      document.removeEventListener('keydown', closeEsc);
    };
  }, []);

  const getInitials = () => {
    const name = profile?.user?.fullName;
    if (!name) return 'U';
    const names = name.trim().split(' ');
    return names.map((n) => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getAvatarUrl = (avatarPath) => {
    if (!avatarPath) return null;
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
    return `${API_URL}/files/${avatarPath}`;
  };

  const handleMarkRead = async (n) => {
    if (n.read_at) return;
    try {
      await markNotificationRead(n.id);
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleNotificationItemClick = (n) => {
    handleMarkRead(n);
    setShowNotifMenu(false);
    if (onNotificationClick) {
      onNotificationClick(n);
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      const now = new Date().toISOString();
      setNotifications((prev) => prev.map((x) => ({ ...x, read_at: x.read_at || now })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (err) {
      console.error('Logout failed:', err);
      navigate('/');
    }
  };

  return (
    <header className="dashboard-header">
      <div className="header-left">
        <div className="logo">
          <img src={logo} alt="ZEROBILLS" className="logo-image" />
          <div className="logo-text-group">
            <span className="logo-text">ZERO <span className="logo-bills">BILLS</span></span>
            <p className="logo-tagline">Save Your Cash For a Better Future</p>
          </div>
        </div>
      </div>
      <div className="header-right">
        <LanguageSelector />
        <button
          type="button"
          className="header-icon-btn chat-btn"
          onClick={() => onChatClick && onChatClick()}
          aria-label="Messages"
        >
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z" />
          </svg>
        </button>

        <div ref={notifRef} style={{ position: 'relative' }}>
          <button
            type="button"
            className="header-icon-btn notification-btn"
            onClick={() => setShowNotifMenu((v) => !v)}
            aria-label="Notifications"
          >
            {unreadCount > 0 && <span className="notification-dot">{unreadCount}</span>}
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" />
            </svg>
          </button>

          {showNotifMenu && (
            <div
              className="profile-menu"
              style={{ width: 'min(310px, calc(100vw - 24px))', maxHeight: 'min(360px, 65dvh)', overflowY: 'auto', padding: '10px', right: 0 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', paddingBottom: '6px', borderBottom: '1px solid #e5e7eb' }}>
                <strong style={{ fontSize: '13px', color: '#111827' }}>Notifications</strong>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAll}
                    style={{ border: 'none', background: 'none', color: '#007E3E', fontSize: '12px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
                  >
                    Mark all read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p style={{ margin: '12px 0', fontSize: '12px', color: '#6b7280', textAlign: 'center' }}>No notifications yet</p>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleNotificationItemClick(n)}
                    style={{
                      display: 'block',
                      width: '100%',
                      textAlign: 'left',
                      padding: '8px',
                      marginBottom: '4px',
                      borderRadius: '8px',
                      background: n.read_at ? '#fff' : '#f0fdf4',
                      border: '1px solid #f3f4f6',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: '12px' }}>
                      <strong style={{ color: '#111827' }}>{n.title}</strong>
                      <span style={{ color: '#6b7280', whiteSpace: 'nowrap' }}>{formatRelativeTime(n.created_at)}</span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#4b5563', marginTop: '2px' }}>{n.body}</div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="profile-menu-wrapper" ref={profileMenuRef}>
          <button
            type="button"
            className="header-icon-btn profile-btn"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            style={{ overflow: 'hidden', borderRadius: '50%' }}
          >
            {avatarBlobUrl ? (
              <img
                src={avatarBlobUrl}
                alt="Profile"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                }}
              />
            ) : (
              <div style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '14px',
                fontWeight: 'bold',
              }}>
                {getInitials()}
              </div>
            )}
          </button>
          {showProfileMenu && (
            <div className="profile-menu">
              <div className="profile-menu-header">
                <div className="profile-menu-avatar">
                  {avatarBlobUrl ? (
                    <img src={avatarBlobUrl} alt="Profile" />
                  ) : (
                    <div className="profile-menu-initials">{getInitials()}</div>
                  )}
                </div>
                <div className="profile-menu-info">
                  <div className="profile-menu-name">{profile?.user?.fullName || 'User'}</div>
                  <div className="profile-menu-email">{profile?.user?.email || profile?.user?.phone || ''}</div>
                </div>
              </div>
              <div className="profile-menu-divider"></div>
              <button type="button" onClick={() => { setShowProfileMenu(false); if (onMyAccountClick) onMyAccountClick(); }}>My Account</button>
              <button type="button" onClick={handleLogout} className="logout-btn">Logout</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
