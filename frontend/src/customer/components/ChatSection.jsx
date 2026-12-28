import React, { useState, useEffect, useRef, useCallback } from 'react';
import '../styles/ChatSection.css';
import '../styles/Responsive.css';
import '../styles/CustomerTheme.css';
import {
  listChatThreads,
  getThreadMessages,
  sendChatMessage,
  markThreadRead,
  getChatFileUrl,
  downloadChatAttachment,
} from '../../api/chat.js';
import { usePolling } from '../../hooks/usePolling.js';
import { AuthImage } from '../../components/AuthImage.jsx';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXT_RE = /\.(pdf|jpe?g|png)$/i;

const formatShortTime = (iso) => {
  if (!iso) return '';
  const normalized = typeof iso === 'string' ? iso.replace(/Z$/i, '') : iso;
  return new Date(normalized).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const formatInrShort = (amount) => {
  const n = Number(amount || 0);
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n >= 100000) return `₹${(n / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  return `₹${n.toLocaleString('en-IN')}`;
};

export default function ChatSection({ messagesTab = 'all', setMessagesTab, onBack, initialProjectCode, initialThreadId }) {
  const [isMobileView, setIsMobileView] = useState(window.innerWidth <= 800);
  const [threads, setThreads] = useState([]);
  const [threadsLoading, setThreadsLoading] = useState(true);
  const [activeThreadId, setActiveThreadId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [expandVendorCard, setExpandVendorCard] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [text, setText] = useState('');
  const [pendingFiles, setPendingFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const lastMessageIdRef = useRef(0);

  const loadThreads = useCallback(async () => {
    try {
      const res = await listChatThreads();
      const list = res?.threads || [];
      setThreads(list);
      setActiveThreadId((prev) => {
        if (initialThreadId) {
          const matchedById = list.find((t) => Number(t.id) === Number(initialThreadId));
          if (matchedById) return matchedById.id;
        }
        if (initialProjectCode) {
          const matched = list.find(
            (t) =>
              String(t.projectCode || '').toLowerCase() === String(initialProjectCode).toLowerCase() ||
              String(t.projectId || '') === String(initialProjectCode)
          );
          if (matched) return matched.id;
        }
        if (prev && list.some((t) => t.id === prev)) return prev;
        return list[0]?.id || null;
      });
    } catch (err) {
      console.error('Failed to load chat threads:', err);
    } finally {
      setThreadsLoading(false);
    }
  }, [initialProjectCode, initialThreadId]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    const handleResize = () => setIsMobileView(window.innerWidth <= 800);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const scrollToBottom = useCallback(() => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, []);

  const loadThreadMessages = useCallback(async (threadId, fullReset = false) => {
    if (!threadId) {
      setMessages([]);
      lastMessageIdRef.current = 0;
      return;
    }
    try {
      if (fullReset) setMessagesLoading(true);
      const res = await getThreadMessages(threadId, { limit: 100 });
      const msgs = res?.messages || [];
      setMessages(msgs);
      const maxId = msgs.length > 0 ? msgs[msgs.length - 1].id : 0;
      lastMessageIdRef.current = maxId;

      await markThreadRead(threadId, maxId).catch(() => {});
      setThreads((prev) => prev.map((t) => (t.id === threadId ? { ...t, unreadCount: 0 } : t)));
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      if (fullReset) setMessagesLoading(false);
    }
  }, []);

  useEffect(() => {
    setErrorMsg('');
    setPendingFiles([]);
    loadThreadMessages(activeThreadId, true);
  }, [activeThreadId, loadThreadMessages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages.length, activeThreadId, scrollToBottom]);

  // 5-second polling for new messages (pauses when tab is hidden)
  const pollNewMessages = useCallback(async () => {
    if (activeThreadId) {
      const after = lastMessageIdRef.current || 0;
      const res = await getThreadMessages(activeThreadId, { after, limit: 100 });
      const incoming = res?.messages || [];
      if (incoming.length > 0) {
        setMessages((prev) => {
          const existingIds = new Set(prev.map((m) => m.id));
          const fresh = incoming.filter((m) => !existingIds.has(m.id));
          if (fresh.length === 0) return prev;
          return [...prev, ...fresh];
        });
        const newestId = incoming[incoming.length - 1].id;
        lastMessageIdRef.current = Math.max(lastMessageIdRef.current, newestId);
        await markThreadRead(activeThreadId, newestId).catch(() => {});
      }
    }
    const threadsRes = await listChatThreads();
    const list = threadsRes?.threads || [];
    setThreads(
      list.map((t) => (t.id === activeThreadId ? { ...t, unreadCount: 0 } : t))
    );
  }, [activeThreadId]);

  usePolling(pollNewMessages, 5000, true);

  const visibleThreads = threads.filter((t) => {
    const matchesTab =
      messagesTab === 'all' ||
      (messagesTab === 'ongoing' && t.statusCategory === 'ongoing') ||
      (messagesTab === 'completed' && t.statusCategory === 'completed') ||
      (messagesTab === 'awaiting' && t.statusCategory === 'awaiting');
    if (!matchesTab) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      (t.partner?.name || '').toLowerCase().includes(q) ||
      (t.projectTitle || '').toLowerCase().includes(q) ||
      (t.projectCode || '').toLowerCase().includes(q)
    );
  });

  const activeThread = threads.find((t) => t.id === activeThreadId) || visibleThreads[0] || null;

  const handleSelectFiles = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    const valid = [];
    for (const f of picked) {
      if (!ALLOWED_EXT_RE.test(f.name)) {
        setErrorMsg(`Unsupported file "${f.name}". Only PDF, JPG, PNG are allowed.`);
        continue;
      }
      if (f.size > MAX_FILE_BYTES) {
        setErrorMsg(`"${f.name}" is too large (max 10MB).`);
        continue;
      }
      valid.push(f);
    }
    if (valid.length > 0) {
      setErrorMsg('');
      setPendingFiles((prev) => [...prev, ...valid].slice(0, 5));
    }
  };

  const handleSend = async () => {
    if (!activeThread || sending) return;
    const body = text.trim();
    if (!body && pendingFiles.length === 0) return;

    try {
      setSending(true);
      setErrorMsg('');
      const created = await sendChatMessage(activeThread.id, { body, files: pendingFiles });
      setMessages((prev) => {
        if (prev.some((m) => m.id === created.id)) return prev;
        return [...prev, created];
      });
      lastMessageIdRef.current = Math.max(lastMessageIdRef.current, created.id);
      setText('');
      setPendingFiles([]);
      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? {
                ...t,
                lastMessage: {
                  id: created.id,
                  isMine: true,
                  body: created.body,
                  hasAttachment: (created.attachments || []).length > 0,
                  attachmentName: created.attachments?.[0]?.originalName || null,
                  createdAt: created.createdAt,
                },
                lastMessageAt: created.createdAt,
                unreadCount: 0,
              }
            : t
        )
      );
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="messages-container">
      {/* Chat List - Show on desktop always, on mobile only when no active thread */}
      {(!isMobileView || !activeThreadId) && (
        <div className="chat-list-sidebar">
        <div className="chat-list-header">
          {onBack && (
            <button 
              type="button" 
              className="chat-list-back-btn" 
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Back button clicked, calling onBack');
                onBack();
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          )}
          <h2 className="chat-list-title">Messages</h2>
          <button
            type="button"
            className="chat-list-search-btn"
            onClick={() => {
              setSearchOpen((o) => !o);
              setSearchQuery('');
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2"/>
              <path d="m21 21-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        {searchOpen && (
          <div style={{ padding: '0 16px 10px' }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search vendor or project..."
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '10px',
                border: '1px solid #d1d5db',
                fontSize: '13px',
                boxSizing: 'border-box',
              }}
            />
          </div>
        )}

        {/* Tabs */}
        <div className="chat-tabs">
          <button
            className={`chat-tab ${messagesTab === 'all' ? 'active' : ''}`}
            onClick={() => setMessagesTab?.('all')}
          >
            All
          </button>
          <button
            className={`chat-tab ${messagesTab === 'awaiting' ? 'active' : ''}`}
            onClick={() => setMessagesTab?.('awaiting')}
          >
            Awaiting Bids
          </button>
          <button
            className={`chat-tab ${messagesTab === 'ongoing' ? 'active' : ''}`}
            onClick={() => setMessagesTab?.('ongoing')}
          >
            Ongoing
          </button>
          <button
            className={`chat-tab ${messagesTab === 'completed' ? 'active' : ''}`}
            onClick={() => setMessagesTab?.('completed')}
          >
            Completed
          </button>
        </div>

        {/* Chat List */}
        <div className="chat-items-list">
          {threadsLoading ? (
            <p style={{ padding: '16px', color: '#6b7280', fontSize: '13px' }}>Loading conversations...</p>
          ) : visibleThreads.length === 0 ? (
            <p style={{ padding: '16px', color: '#6b7280', fontSize: '13px' }}>
              No project conversations yet. Finalize a bid to start chatting with your vendor.
            </p>
          ) : (
            visibleThreads.map((chat) => {
              const lm = chat.lastMessage;
              const previewText = lm
                ? `${lm.isMine ? 'You: ' : ''}${lm.body || (lm.hasAttachment ? `📎 ${lm.attachmentName || 'Attachment'}` : '')}`
                : `${chat.projectCode || 'Project'} • Start chatting`;
              return (
                <div
                  key={chat.id}
                  className={`chat-list-item ${activeThread?.id === chat.id ? 'active' : ''}`}
                  onClick={() => setActiveThreadId(chat.id)}
                >
                  <div className={`chat-avatar ${chat.statusCategory === 'ongoing' ? 'green' : ''}`}>
                    {chat.partner?.initials || 'ZB'}
                  </div>
                  <div className="chat-info">
                    <h4 className="chat-vendor-name">{chat.partner?.name || 'Vendor'}</h4>
                    <p className="chat-preview">{previewText}</p>
                  </div>
                  <div className="chat-time-badge">
                    <span className="chat-time">{formatShortTime(chat.lastMessageAt)}</span>
                    {chat.unreadCount > 0 && activeThread?.id !== chat.id && (
                      <span
                        style={{
                          minWidth: '18px',
                          height: '18px',
                          padding: '0 5px',
                          borderRadius: '999px',
                          background: '#007E3E',
                          color: '#fff',
                          fontSize: '11px',
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {chat.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
        </div>
      )}

      {/* Chat View - Show on desktop always, on mobile only when thread is active */}
      {(!isMobileView || activeThreadId) && (
      <div className="chat-view-main">
        {!activeThread ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', padding: '24px' }}>
            Select a project conversation to view messages.
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="chat-view-header">
              {/* Mobile Back Button */}
              <button 
                type="button" 
                className="chat-view-back-btn"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('Chat view back button clicked, clearing activeThreadId');
                  setActiveThreadId(null);
                }}
                title="Back to list"
              >
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              
              <div className="chat-view-vendor">
                <div className="chat-view-avatar">{activeThread.partner?.initials || 'ZB'}</div>
                <div>
                  <h3 className="chat-view-vendor-name">{activeThread.partner?.name || 'Vendor'}</h3>
                  <p className="chat-view-vendor-spec">
                    {[
                      activeThread.projectTitle,
                      activeThread.capacityKw ? `${activeThread.capacityKw}kW` : null,
                      activeThread.projectCode,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                </div>
              </div>
              <button type="button" className="chat-view-menu-btn" onClick={() => setExpandVendorCard((e) => !e)} title="Project details">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="5" cy="12" r="2"/>
                  <circle cx="12" cy="12" r="2"/>
                  <circle cx="19" cy="12" r="2"/>
                </svg>
              </button>
            </div>

            {/* Chat Messages */}
            <div className="chat-messages" ref={messagesContainerRef}>
              {/* Vendor / Project Detail Card */}
              <div className="vendor-detail-card">
                <div className="vendor-price-section">
                  <div className="vendor-price">{formatInrShort(activeThread.totalAmount)}</div>
                  <div className="vendor-right-section">
                    <div className="vendor-subsidy">
                      {activeThread.subsidyEstimate
                        ? `~${formatInrShort(activeThread.subsidyEstimate)} subsidy est.`
                        : activeThread.projectCode || ''}
                    </div>
                    <button
                      type="button"
                      className={`vendor-expand-btn ${expandVendorCard ? 'expanded' : ''}`}
                      onClick={() => setExpandVendorCard(!expandVendorCard)}
                    >
                      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M19 15l-7-7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                  </div>
                </div>

                {expandVendorCard && (
                  <>
                    <div className="vendor-specs-row">
                      {activeThread.panelBrand && (
                        <div className="spec-item">
                          <span className="spec-label">Panel</span>
                          <span className="spec-value">{activeThread.panelBrand}</span>
                        </div>
                      )}
                      {activeThread.inverterBrand && (
                        <div className="spec-item">
                          <span className="spec-label">Inverter</span>
                          <span className="spec-value">{activeThread.inverterBrand}</span>
                        </div>
                      )}
                      {activeThread.cableBrand && (
                        <div className="spec-item">
                          <span className="spec-label">Cable</span>
                          <span className="spec-value">{activeThread.cableBrand}</span>
                        </div>
                      )}
                    </div>

                    <div className="vendor-benefits">
                      {activeThread.warrantyYears && (
                        <div className="benefit-item">
                          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M20 6L9 17l-5-5" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                          <span>{activeThread.warrantyYears}yr warranty</span>
                        </div>
                      )}
                      {activeThread.installWeeks && (
                        <div className="benefit-item">
                          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="12" cy="12" r="10" stroke="#FF9500" strokeWidth="2"/>
                            <path d="M12 7v5l3 2" stroke="#FF9500" strokeWidth="2" strokeLinecap="round"/>
                          </svg>
                          <span>{activeThread.installWeeks} weeks install</span>
                        </div>
                      )}
                      <div className="benefit-item">
                        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <rect x="2" y="6" width="20" height="12" rx="1" stroke="#007E3E" strokeWidth="2"/>
                          <path d="M6 10h4M6 14h4" stroke="#007E3E" strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                        <span>{activeThread.emiAvailable ? 'EMI available' : 'Standard payment'}</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {messagesLoading ? (
                <p style={{ textAlign: 'center', color: '#6b7280', fontSize: '13px' }}>Loading messages...</p>
              ) : messages.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#6b7280', fontSize: '13px' }}>
                  No messages yet. Say hello to {activeThread.partner?.name}!
                </p>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className={`message ${m.isMine ? 'user-msg' : 'vendor-msg'}`}>
                    <div className={`msg-bubble ${m.isMine ? 'user-bubble' : 'vendor-bubble'}`}>
                      {m.body && <p className="msg-text">{m.body}</p>}
                      {(m.attachments || []).map((att) => {
                        const isImg = att.mimeType?.startsWith('image/');
                        return (
                          <div key={att.id || att.filePath} style={{ marginTop: m.body ? '8px' : 0 }}>
                            {isImg ? (
                              <AuthImage
                                src={getChatFileUrl(att.filePath)}
                                alt={att.originalName || 'Attachment'}
                                style={{ maxWidth: '220px', maxHeight: '180px', borderRadius: '8px', display: 'block', cursor: 'pointer' }}
                                onClick={() => downloadChatAttachment(att.filePath, att.originalName)}
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => downloadChatAttachment(att.filePath, att.originalName)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  padding: '6px 10px',
                                  borderRadius: '8px',
                                  border: '1px solid rgba(0,0,0,0.12)',
                                  background: m.isMine ? 'rgba(255,255,255,0.15)' : '#f3f4f6',
                                  color: 'inherit',
                                  fontSize: '12px',
                                  cursor: 'pointer',
                                }}
                              >
                                📎 {att.originalName || 'Download document'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <span className="msg-time">{formatShortTime(m.createdAt)}</span>
                  </div>
                ))
              )}
            </div>

            {/* Pending attachments & error */}
            {(errorMsg || pendingFiles.length > 0) && (
              <div style={{ padding: '8px 16px', background: '#f9fafb', borderTop: '1px solid #e5e7eb' }}>
                {errorMsg && <p style={{ margin: '0 0 6px', color: '#dc2626', fontSize: '12px' }}>{errorMsg}</p>}
                {pendingFiles.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {pendingFiles.map((f, idx) => (
                      <span
                        key={`${f.name}-${idx}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '4px 10px',
                          background: '#ecfdf5',
                          border: '1px solid #a7f3d0',
                          borderRadius: '999px',
                          fontSize: '12px',
                          color: '#065f46',
                        }}
                      >
                        {f.name}
                        <button
                          type="button"
                          onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
                          style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#065f46', fontWeight: 700 }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Message Input */}
            <div className="chat-input-area">
              <div className="chat-input-wrapper">
                <input
                  type="text"
                  className="chat-input"
                  placeholder="Type message here..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                />
                <button
                  type="button"
                  className="chat-attach-btn"
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach PDF or image (max 10MB)"
                >
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  multiple
                  hidden
                  onChange={handleSelectFiles}
                />
              </div>
              <button
                type="button"
                className="chat-send-btn"
                disabled={sending || (!text.trim() && pendingFiles.length === 0)}
                onClick={handleSend}
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                </svg>
              </button>
            </div>
          </>
        )}
      </div>
      )}
    </div>
  );
}
