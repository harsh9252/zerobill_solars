import React from 'react';
import '../../vendor/styles/VendorRightSidebar.css';
import '../../vendor/styles/VendorResponsive.css';
import { ChevronRightIcon } from './B2BIcons';

/* ---------- Component ---------- */
// onViewAllChats: Messages page khole
// onOpenChat(chat): (optional) ek chat seedha kholne ke liye
export default function B2BRightSidebar({ chats = [], onViewAllChats, onOpenChat }) {
  const handleOpenChat = (chat) => {
    if (onOpenChat) onOpenChat(chat);
    else if (onViewAllChats) onViewAllChats();
  };

  return (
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
  );
}
