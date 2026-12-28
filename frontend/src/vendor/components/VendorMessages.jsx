import React, { useState, useRef, useEffect, useCallback } from 'react';
import '../styles/VendorMessages.css';
import '../styles/VendorResponsive.css';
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

/* ---------- Icons ---------- */
const BackIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="2" />
    <path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7 7l10 10M17 7L7 17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

const ClipIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.5 17.2a1.7 1.7 0 01-2.4-2.4l7.4-7.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SendIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M21 3L10 14M21 3l-7 18-4-7-7-4 18-7z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const filters = [
  { key: 'all', label: 'All' },
  { key: 'ongoing', label: 'Ongoing' },
  { key: 'completed', label: 'Completed' },
];

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXT_RE = /\.(pdf|jpe?g|png)$/i;

const initialsOf = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'CU';

const formatTime = (iso) => {
  if (!iso) return '';
  const normalized = typeof iso === 'string' ? iso.replace(/Z$/i, '') : iso;
  return new Date(normalized).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).toUpperCase();
};

function Avatar({ chat, size = 'md' }) {
  const avatarPath = chat?.partner?.avatarPath;
  const name = chat?.partner?.name || 'Customer';
  return avatarPath ? (
    <AuthImage
      className={`vmsg-avatar ${size}`}
      src={getChatFileUrl(avatarPath)}
      alt={name}
      fallback={<span className={`vmsg-avatar ${size}`}>{chat?.partner?.initials || initialsOf(name)}</span>}
    />
  ) : (
    <span className={`vmsg-avatar ${size}`}>{chat?.partner?.initials || initialsOf(name)}</span>
  );
}

/* ---------- Component ---------- */
export default function VendorMessages({ onBack, initialChatId, initialProjectCode }) {
  const [chats, setChats] = useState([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [activeId, setActiveId] = useState(initialChatId || null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [filter, setFilter] = useState('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [text, setText] = useState('');
  const [pendingFiles, setPendingFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [mobileChat, setMobileChat] = useState(false);

  const fileRef = useRef(null);
  const bodyRef = useRef(null);
  const lastMsgIdRef = useRef(0);

  const loadThreads = useCallback(async () => {
    try {
      const res = await listChatThreads();
      const list = res?.threads || [];
      setChats(list);
      setActiveId((prev) => {
        if (initialProjectCode) {
          const matched = list.find(
            (t) =>
              String(t.projectCode || '').toLowerCase() === String(initialProjectCode).toLowerCase() ||
              String(t.projectId || '') === String(initialProjectCode)
          );
          if (matched) {
            setMobileChat(true);
            return matched.id;
          }
        }
        if (initialChatId && list.some((t) => Number(t.id) === Number(initialChatId))) {
          setMobileChat(true);
          return Number(initialChatId);
        }
        if (prev && list.some((t) => t.id === prev)) return prev;
        return list[0]?.id || null;
      });
    } catch (err) {
      console.error('Failed to load vendor threads:', err);
    } finally {
      setLoadingThreads(false);
    }
  }, [initialChatId, initialProjectCode]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  const active = chats.find((c) => c.id === activeId) || null;

  const loadMessages = useCallback(async (threadId) => {
    if (!threadId) {
      setMessages([]);
      lastMsgIdRef.current = 0;
      return;
    }
    try {
      setLoadingMessages(true);
      const res = await getThreadMessages(threadId, { limit: 100 });
      const msgs = res?.messages || [];
      setMessages(msgs);
      const maxId = msgs.length > 0 ? msgs[msgs.length - 1].id : 0;
      lastMsgIdRef.current = maxId;

      await markThreadRead(threadId, maxId).catch(() => {});
      setChats((cs) => cs.map((c) => (c.id === threadId ? { ...c, unreadCount: 0 } : c)));
    } catch (err) {
      console.error('Failed to load thread messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    setErrorMsg('');
    setPendingFiles([]);
    loadMessages(activeId);
  }, [activeId, loadMessages]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages.length, activeId]);

  const pollUpdates = useCallback(async () => {
    if (activeId) {
      const after = lastMsgIdRef.current || 0;
      const res = await getThreadMessages(activeId, { after, limit: 100 });
      const incoming = res?.messages || [];
      if (incoming.length > 0) {
        setMessages((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          const fresh = incoming.filter((m) => !seen.has(m.id));
          return fresh.length > 0 ? [...prev, ...fresh] : prev;
        });
        const newestId = incoming[incoming.length - 1].id;
        lastMsgIdRef.current = Math.max(lastMsgIdRef.current, newestId);
        await markThreadRead(activeId, newestId).catch(() => {});
      }
    }
    const threadsRes = await listChatThreads();
    const list = threadsRes?.threads || [];
    setChats(list.map((t) => (t.id === activeId ? { ...t, unreadCount: 0 } : t)));
  }, [activeId]);

  usePolling(pollUpdates, 5000, true);

  const visible = chats.filter((c) => {
    const statusOk = filter === 'all' || c.statusCategory === filter;
    if (!statusOk) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      (c.partner?.name || '').toLowerCase().includes(q) ||
      (c.projectTitle || '').toLowerCase().includes(q) ||
      (c.projectCode || '').toLowerCase().includes(q)
    );
  });

  const openChat = (id) => {
    setActiveId(id);
    setMobileChat(true);
    setChats((cs) => cs.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c)));
  };

  const handleSend = async () => {
    if (!active || sending) return;
    const value = text.trim();
    if (!value && pendingFiles.length === 0) return;

    try {
      setSending(true);
      setErrorMsg('');
      const created = await sendChatMessage(active.id, { body: value, files: pendingFiles });
      setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
      lastMsgIdRef.current = Math.max(lastMsgIdRef.current, created.id);
      setText('');
      setPendingFiles([]);
      setChats((cs) =>
        cs.map((c) =>
          c.id === active.id
            ? {
                ...c,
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
            : c
        )
      );
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleAttach = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    const valid = [];
    for (const file of picked) {
      if (!ALLOWED_EXT_RE.test(file.name)) {
        setErrorMsg(`Unsupported file "${file.name}". Only PDF, JPG, PNG are allowed.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setErrorMsg(`"${file.name}" is too large (max 10MB).`);
        continue;
      }
      valid.push(file);
    }
    if (valid.length > 0) {
      setErrorMsg('');
      setPendingFiles((prev) => [...prev, ...valid].slice(0, 5));
    }
  };

  const toggleSearch = () => {
    setSearchOpen((o) => !o);
    setQuery('');
  };

  return (
    <div className={`vmsg ${mobileChat ? 'show-chat' : ''}`}>
      {/* ---------- Left: list ---------- */}
      <aside className="vmsg-list-card">
        <div className="vmsg-list-head">
          <button type="button" className="vmsg-back" onClick={onBack}>
            <BackIcon />
          </button>
          <h2 className="vmsg-title">Messages</h2>
          <button type="button" className="vmsg-search-btn" onClick={toggleSearch}>
            {searchOpen ? <CloseIcon /> : <SearchIcon />}
          </button>
        </div>

        {searchOpen && (
          <div className="vmsg-search">
            <input
              autoFocus
              type="text"
              placeholder="Search messages"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        )}

        <div className="vmsg-filters">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`vmsg-filter ${filter === f.key ? 'active' : ''}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <ul className="vmsg-list">
          {loadingThreads && <li className="vmsg-empty">Loading conversations...</li>}
          {!loadingThreads && visible.length === 0 && <li className="vmsg-empty">No conversations found</li>}
          {visible.map((c) => {
            const lm = c.lastMessage;
            const preview = lm
              ? `${lm.isMine ? 'You: ' : ''}${lm.body || (lm.hasAttachment ? lm.attachmentName || 'Attachment' : '')}`
              : `${c.projectCode || 'Project'} • Start chatting`;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  className={`vmsg-item ${c.id === active?.id ? 'active' : ''}`}
                  onClick={() => openChat(c.id)}
                >
                  <Avatar chat={c} />
                  <span className="vmsg-item-body">
                    <span className="vmsg-item-row">
                      <span className="vmsg-item-name">{c.partner?.name || 'Customer'}</span>
                      <span className="vmsg-item-time">{formatTime(c.lastMessageAt)}</span>
                    </span>
                    <span className="vmsg-item-row">
                      <span className="vmsg-item-preview">{preview}</span>
                      {c.unreadCount > 0 && c.id !== active?.id && (
                        <span className="vmsg-unread">{c.unreadCount}</span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* ---------- Right: conversation ---------- */}
      <section className="vmsg-chat-card">
        {!active ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280', padding: '24px' }}>
            Select a project conversation to start messaging.
          </div>
        ) : (
          <>
            <div className="vmsg-chat-head">
              <button type="button" className="vmsg-back vmsg-back-mobile" onClick={() => setMobileChat(false)}>
                <BackIcon />
              </button>
              <Avatar chat={active} size="sm" />
              <div className="vmsg-chat-info">
                <b>{active.partner?.name || 'Customer'}</b>
                <span>
                  {[active.projectTitle, active.capacityKw ? `${active.capacityKw} kW` : null, active.projectCode]
                    .filter(Boolean)
                    .join(' • ')}
                </span>
              </div>
            </div>

            <div className="vmsg-chat-body" ref={bodyRef}>
              {loadingMessages ? (
                <p style={{ textAlign: 'center', color: '#6b7280', fontSize: '13px' }}>Loading messages...</p>
              ) : messages.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#6b7280', fontSize: '13px' }}>
                  No messages yet. Say hello to {active.partner?.name || 'the customer'}!
                </p>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className={`vmsg-bubble-row ${m.isMine ? 'mine' : ''}`}>
                    <div className="vmsg-bubble">
                      {m.body && <div>{m.body}</div>}
                      {(m.attachments || []).map((att) => {
                        const isImg = att.mimeType?.startsWith('image/');
                        return (
                          <div key={att.id || att.filePath} style={{ marginTop: m.body ? '6px' : 0 }}>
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
                                className="vmsg-file"
                                style={{ background: 'none', border: 'none', padding: 0, color: 'inherit', cursor: 'pointer' }}
                                onClick={() => downloadChatAttachment(att.filePath, att.originalName)}
                              >
                                <ClipIcon /> {att.originalName || 'Download file'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                      <span className="vmsg-bubble-time">{formatTime(m.createdAt)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {(errorMsg || pendingFiles.length > 0) && (
              <div style={{ padding: '6px 14px', background: '#f9fafb', borderTop: '1px solid #e5e7eb' }}>
                {errorMsg && <p style={{ margin: '0 0 4px', color: '#dc2626', fontSize: '12px' }}>{errorMsg}</p>}
                {pendingFiles.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {pendingFiles.map((f, idx) => (
                      <span
                        key={`${f.name}-${idx}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '3px 9px',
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

            <div className="vmsg-composer">
              <div className="vmsg-input-wrap">
                <input
                  type="text"
                  placeholder="Type message here..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                />
                <button type="button" className="vmsg-attach" onClick={() => fileRef.current?.click()}>
                  <ClipIcon />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  multiple
                  hidden
                  onChange={handleAttach}
                />
              </div>
              <button
                type="button"
                className="vmsg-send"
                onClick={handleSend}
                disabled={sending || (!text.trim() && pendingFiles.length === 0)}
              >
                <SendIcon />
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
