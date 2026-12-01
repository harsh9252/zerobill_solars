import React, { useState, useRef, useEffect } from 'react';
import '../styles/VendorMessages.css';
import '../styles/VendorResponsive.css';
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

/* ---------- Data (API se aayega) ---------- */
// avatar khali ho to initials dikhenge
const chatsData = [
  { id: 1, name: 'Akash Sangwan', avatar: '', project: 'Battery Storage - 5kW', status: 'ongoing', time: '12:25 PM', preview: 'You: Our team can visit on wednesday....', unread: 0, messages: [] },
  { id: 2, name: 'Lina Martinez', avatar: '', project: 'Solar Array - 10 kW', status: 'ongoing', time: '09:25 AM', preview: 'You: Follow-up meeting on Tuesday....', unread: 2, messages: [] },
  { id: 3, name: 'James Lee', avatar: '', project: 'Rooftop Solar - 5kW', status: 'completed', time: '09:25 AM', preview: 'You: Follow-up meeting on Tuesday....', unread: 5, messages: [] },
  { id: 4, name: 'Priya Gupta', avatar: '', project: 'Battery Storage - 5kW', status: 'ongoing', time: '09:25 AM', preview: 'You: Follow-up meeting on Tuesday....', unread: 1, messages: [] },
  { id: 5, name: 'BrightSolar Co.', avatar: '', project: 'Solar Array - 10 kW', status: 'ongoing', time: '09:25 AM', preview: 'You: Follow-up meeting on Tuesday....', unread: 4, messages: [] },
  { id: 6, name: 'BrightSolar Co.', avatar: '', project: 'Rooftop Solar - 5kW', status: 'completed', time: '09:25 AM', preview: 'You: Follow-up meeting on Tuesday....', unread: 1, messages: [] },
  { id: 7, name: 'BrightSolar Co.', avatar: '', project: 'Battery Storage - 5kW', status: 'completed', time: '09:25 AM', preview: 'You: Follow-up meeting on Tuesday....', unread: 0, messages: [] },
];

const filters = [
  { key: 'all', label: 'All' },
  { key: 'ongoing', label: 'Ongoing' },
  { key: 'completed', label: 'Completed' },
];

const initialsOf = (name) =>
  name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

const nowTime = () =>
  new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase();

function Avatar({ chat, size = 'md' }) {
  return chat.avatar ? (
    <img className={`vmsg-avatar ${size}`} src={chat.avatar} alt={chat.name} />
  ) : (
    <span className={`vmsg-avatar ${size}`}>{initialsOf(chat.name)}</span>
  );
}

/* ---------- Component ---------- */
export default function VendorMessages({ onBack, initialChatId }) {
  const [chats, setChats] = useState(chatsData);
  const [activeId, setActiveId] = useState(initialChatId || chatsData[0].id);
  const [filter, setFilter] = useState('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [text, setText] = useState('');
  const [mobileChat, setMobileChat] = useState(false); // mobile: list ya chat dikhana
  const fileRef = useRef(null);
  const bodyRef = useRef(null);

  const active = chats.find((c) => c.id === activeId) || chats[0];

  const visible = chats.filter(
    (c) =>
      (filter === 'all' || c.status === filter) &&
      c.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  // naya message aate hi neeche scroll
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [active.messages.length, activeId]);

  const openChat = (id) => {
    setActiveId(id);
    setMobileChat(true);
    // unread clear
    setChats((cs) => cs.map((c) => (c.id === id ? { ...c, unread: 0 } : c)));
  };

  const pushMessage = (msg, preview) => {
    setChats((cs) =>
      cs.map((c) =>
        c.id === active.id
          ? { ...c, messages: [...c.messages, msg], preview: `You: ${preview}`, time: msg.time }
          : c
      )
    );
  };

  const handleSend = () => {
    const value = text.trim();
    if (!value) return;
    // TODO: API - message bhejein (active.id, value)
    pushMessage({ id: Date.now(), mine: true, text: value, time: nowTime() }, value);
    setText('');
  };

  const handleAttach = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // TODO: API - file upload (active.id, file)
    pushMessage({ id: Date.now(), mine: true, file: file.name, time: nowTime() }, file.name);
    e.target.value = '';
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
          {visible.length === 0 && <li className="vmsg-empty">No conversations found</li>}
          {visible.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className={`vmsg-item ${c.id === active.id ? 'active' : ''}`}
                onClick={() => openChat(c.id)}
              >
                <Avatar chat={c} />
                <span className="vmsg-item-body">
                  <span className="vmsg-item-row">
                    <span className="vmsg-item-name">{c.name}</span>
                    <span className="vmsg-item-time">{c.time}</span>
                  </span>
                  <span className="vmsg-item-row">
                    <span className="vmsg-item-preview">{c.preview}</span>
                    {c.unread > 0 && c.id !== active.id && (
                      <span className="vmsg-unread">{c.unread}</span>
                    )}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {/* ---------- Right: conversation ---------- */}
      <section className="vmsg-chat-card">
        <div className="vmsg-chat-head">
          <button type="button" className="vmsg-back vmsg-back-mobile" onClick={() => setMobileChat(false)}>
            <BackIcon />
          </button>
          <Avatar chat={active} size="sm" />
          <div className="vmsg-chat-info">
            <b>{active.name}</b>
            <span>{active.project}</span>
          </div>
        </div>

        <div className="vmsg-chat-body" ref={bodyRef}>
          {active.messages.map((m) => (
            <div key={m.id} className={`vmsg-bubble-row ${m.mine ? 'mine' : ''}`}>
              <div className="vmsg-bubble">
                {m.file ? <span className="vmsg-file"><ClipIcon /> {m.file}</span> : m.text}
                <span className="vmsg-bubble-time">{m.time}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="vmsg-composer">
          <div className="vmsg-input-wrap">
            <input
              type="text"
              placeholder="Type message here..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            />
            <button type="button" className="vmsg-attach" onClick={() => fileRef.current?.click()}>
              <ClipIcon />
            </button>
            <input ref={fileRef} type="file" hidden onChange={handleAttach} />
          </div>
          <button type="button" className="vmsg-send" onClick={handleSend} disabled={!text.trim()}>
            <SendIcon />
          </button>
        </div>
      </section>
    </div>
  );
}
