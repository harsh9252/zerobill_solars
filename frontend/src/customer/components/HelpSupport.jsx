import React, { useState, useRef, useEffect } from 'react';
import '../styles/HelpSupport.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';
import { listSupportTickets, createSupportTicket } from '../../api/issues';

const getTime = (d = new Date()) =>
  new Date(d).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export default function HelpSupport({ onBack }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      from: 'bot',
      text: 'Hi! Need help with a project, payment, or bid? Send us a message and our support team will reply right here.',
      time: getTime(),
    },
  ]);
  const [input, setInput] = useState('');
  const [attachedFile, setAttachedFile] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);

  const loadTickets = async () => {
    try {
      const res = await listSupportTickets();
      const tickets = res?.tickets || res?.items || [];
      if (tickets.length === 0) return;
      const ordered = [...tickets].reverse();
      const built = [];
      ordered.forEach((t) => {
        built.push({
          id: `t-${t.id}`,
          from: 'user',
          text: t.subject && t.subject !== 'Help & Support' ? `[${t.subject}] ${t.message}` : t.message,
          time: getTime(t.createdAt || new Date()),
        });
        if (t.adminReply) {
          built.push({
            id: `r-${t.id}`,
            from: 'bot',
            text: t.adminReply,
            time: getTime(t.repliedAt || t.updatedAt || new Date()),
          });
        } else {
          built.push({
            id: `ack-${t.id}`,
            from: 'bot',
            text: `Ticket #${t.id} received (${t.status || 'open'}). Our support team will respond shortly.`,
            time: getTime(t.createdAt || new Date()),
          });
        }
      });
      setMessages(built);
    } catch {
      // Keep welcome state if loading fails
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sending) return;
    try {
      setSending(true);
      setError('');
      await createSupportTicket({
        subject: 'Help & Support',
        message: text,
        file: attachedFile,
      });
      setInput('');
      setAttachedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadTickets();
    } catch (err) {
      setError(err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSend();
  };

  return (
    <div className="help-container">
      {/* Header */}
      <div className="help-header">
        <button className="help-back-btn" onClick={onBack}>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="help-title">Zero Bill Energy </h1>
        <div className="help-logo">
          <svg viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2C12 2 5 8 5 14a7 7 0 0014 0c0-6-7-12-7-12zm0 17.5c-.4 0-.75-.35-.75-.75V13l-2-2 1-1 1 1V8h1.5v4l1-1 1 1-2 2v5.75c0 .4-.35.75-.75.75z" />
          </svg>
        </div>
      </div>

      {/* Messages */}
      <div className="help-messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`help-message-row ${msg.from}`}>
            <div className={`help-bubble ${msg.from}`}>{msg.text}</div>
            <span className="help-time">{msg.time}</span>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div style={{ padding: '6px 16px', color: '#DC2626', fontSize: '12px' }}>{error}</div>
      )}
      {attachedFile && (
        <div style={{ padding: '4px 16px', fontSize: '12px', color: '#007E3E', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>Attached: {attachedFile.name}</span>
          <button type="button" onClick={() => setAttachedFile(null)} style={{ border: 'none', background: 'none', color: '#DC2626', cursor: 'pointer', fontSize: '12px' }}>Remove</button>
        </div>
      )}

      {/* Input */}
      <div className="help-input-bar">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setAttachedFile(f);
          }}
        />
        <div className="help-input-wrap">
          <input
            type="text"
            className="help-input"
            placeholder="Type message here..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sending}
          />
          <button className="help-attach-btn" type="button" onClick={() => fileInputRef.current?.click()}>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        <button className="help-send-btn" onClick={handleSend} disabled={sending}>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}