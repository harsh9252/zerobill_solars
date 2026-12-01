import React, { useState } from 'react';
import '../styles/ChatSection.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';   
export default function ChatSection({ messagesTab, setMessagesTab, onBack }) {
  const [selectedChat, setSelectedChat] = useState(0);
  const [expandVendorCard, setExpandVendorCard] = useState(false);

  const chats = [
    {
      id: 1,
      name: 'Green Power India',
      initials: 'GP',
      message: 'You: Our team can visit on wednesday...',
      time: '12:25 PM',
      online: true,
      isActive: true
    },
    {
      id: 2,
      name: 'BrightSolar Co.',
      initials: 'BS',
      message: 'You: Follow-up meeting on Tuesday...',
      time: '09:25 AM',
      online: true,
    },
    {
      id: 3,
      name: 'BrightSolar Co.',
      initials: 'BS',
      message: 'You: Follow-up meeting on Tuesday...',
      time: '09:25 AM',
      online: true,
    },
    {
      id: 4,
      name: 'BrightSolar Co.',
      initials: 'BS',
      message: 'You: Follow-up meeting on Tuesday...',
      time: '09:25 AM',
      online: true,
    },
    {
      id: 5,
      name: 'BrightSolar Co.',
      initials: 'BS',
      message: 'You: Follow-up meeting on Tuesday...',
      time: '09:25 AM',
      online: true,
    },
    {
      id: 6,
      name: 'BrightSolar Co.',
      initials: 'BS',
      message: 'You: Follow-up meeting on Tuesday...',
      time: '09:25 AM',
      online: true,
    },
    {
      id: 7,
      name: 'BrightSolar Co.',
      initials: 'BS',
      message: 'You: Follow-up meeting on Tuesday...',
      time: '09:25 AM',
      online: true,
    }
  ];

  return (
    <div className="messages-container">
      {/* Chat List - Right Side */}
      <div className="chat-list-sidebar">
        <div className="chat-list-header">
          {onBack && (
            <button 
              className="chat-list-back-btn"
              onClick={onBack}
            >
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          )}
          <h2 className="chat-list-title">Messages</h2>
          <button className="chat-list-search-btn">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2"/>
              <path d="m21 21-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="chat-tabs">
          <button 
            className={`chat-tab ${messagesTab === 'all' ? 'active' : ''}`}
            onClick={() => setMessagesTab('all')}
          >
            All
          </button>
          <button 
            className={`chat-tab ${messagesTab === 'awaiting' ? 'active' : ''}`}
            onClick={() => setMessagesTab('awaiting')}
          >
            Awaiting Bids
          </button>
          <button 
            className={`chat-tab ${messagesTab === 'ongoing' ? 'active' : ''}`}
            onClick={() => setMessagesTab('ongoing')}
          >
            Ongoing
          </button>
          <button 
            className={`chat-tab ${messagesTab === 'completed' ? 'active' : ''}`}
            onClick={() => setMessagesTab('completed')}
          >
            Completed
          </button>
        </div>

        {/* Chat List */}
        <div className="chat-items-list">
          {chats.map((chat, index) => (
            <div 
              key={chat.id}
              className={`chat-list-item ${index === selectedChat ? 'active' : ''}`}
              onClick={() => setSelectedChat(index)}
            >
              <div className={`chat-avatar ${chat.isActive ? 'green' : ''}`}>{chat.initials}</div>
              <div className="chat-info">
                <h4 className="chat-vendor-name">{chat.name}</h4>
                <p className="chat-preview">{chat.message}</p>
              </div>
              <div className="chat-time-badge">
                <span className="chat-time">{chat.time}</span>
                {chat.online && <div className="online-dot"></div>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chat View - Main Area */}
      <div className="chat-view-main">
        {/* Chat Header */}
        <div className="chat-view-header">
          <div className="chat-view-vendor">
            <div className="chat-view-avatar">GP</div>
            <div>
              <h3 className="chat-view-vendor-name">Green Power India</h3>
              <p className="chat-view-vendor-spec">Battery Storage - 5kW</p>
            </div>
          </div>
          <button className="chat-view-menu-btn">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <circle cx="5" cy="12" r="2"/>
              <circle cx="12" cy="12" r="2"/>
              <circle cx="19" cy="12" r="2"/>
            </svg>
          </button>
        </div>

        {/* Chat Messages */}
        <div className="chat-messages">
          {/* Vendor Detail Card */}
          <div className="vendor-detail-card">
            <div className="vendor-price-section">
              <div className="vendor-price">₹2.72 L</div>
              <div className="vendor-right-section">
                <div className="vendor-subsidy">~₹78k subsidy est.</div>
                <button 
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
                  <div className="spec-item">
                    <span className="spec-label">Panel</span>
                    <span className="spec-value">Adani 5.5kW</span>
                  </div>
                  <div className="spec-item">
                    <span className="spec-label">Inverter</span>
                    <span className="spec-value">Growatt</span>
                  </div>
                  <div className="spec-item">
                    <span className="spec-label">Cable</span>
                    <span className="spec-value">Polycab</span>
                  </div>
                </div>

                <div className="vendor-benefits">
                  <div className="benefit-item">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M20 6L9 17l-5-5" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span>25yr warranty</span>
                  </div>
                  <div className="benefit-item">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="12" cy="12" r="10" stroke="#FF9500" strokeWidth="2"/>
                      <path d="M12 7v5l3 2" stroke="#FF9500" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                    <span>5 weeks install</span>
                  </div>
                  <div className="benefit-item">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <rect x="2" y="6" width="20" height="12" rx="1" stroke="#007E3E" strokeWidth="2"/>
                      <path d="M6 10h4M6 14h4" stroke="#007E3E" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                    <span>EMI available</span>
                  </div>
                </div>

                <button className="finalize-vendor-btn">Finalize Vendor</button>
              </>
            )}
          </div>

          {/* Vendor Message */}
          <div className="message vendor-msg">
            <div className="msg-bubble vendor-bubble">
              <p className="msg-text">Can you share the pricing including installation and warranty?</p>
            </div>
            <span className="msg-time">12:00 PM</span>
          </div>

          {/* Your Message */}
          <div className="message user-msg">
            <div className="msg-bubble user-bubble">
              <p className="msg-text">Hi Chandra, thank you for selecting us. We can offer you high-efficiency Tier-1 panels.</p>
            </div>
            <span className="msg-time">12:00 PM</span>
          </div>
        </div>

        {/* Message Input */}
        <div className="chat-input-area">
          <div className="chat-input-wrapper">
            <input 
              type="text" 
              className="chat-input" 
              placeholder="Type message here..."
            />
            <button className="chat-attach-btn">
              <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
          <button className="chat-send-btn">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
