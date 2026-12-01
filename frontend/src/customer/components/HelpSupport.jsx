import React, { useState, useRef, useEffect } from 'react';
import '../styles/HelpSupport.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';   
const getTime = () =>
  new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export default function HelpSupport({ onBack }) {
  const [messages, setMessages] = useState([
    {
      id: 1,
      from: 'user',
      text: 'Can you share the pricing including installation and warranty?',
      time: '12:00 PM',
    },
    {
      id: 2,
      from: 'bot',
      text: 'Hi Chandra, thank you for selecting us. We can offer you high-efficiency Tier-1 panels.',
      time: '12:00 PM',
    },
  ]);
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    const text = input.trim();
    if (!text) return;
    setMessages((prev) => [
      ...prev,
      { id: Date.now(), from: 'user', text, time: getTime() },
    ]);
    setInput('');
    // TODO: yahan API call karke bot ka reply messages mein add karein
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

      {/* Input */}
      <div className="help-input-bar">
        <div className="help-input-wrap">
          <input
            type="text"
            className="help-input"
            placeholder="Type message here..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button className="help-attach-btn" type="button">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        <button className="help-send-btn" onClick={handleSend}>
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}