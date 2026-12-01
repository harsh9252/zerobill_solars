import React from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import { CloseIcon, ChevronRightIcon, LeafIcon, WhatsAppIcon } from './B2BIcons';

const options = [
  {
    key: 'platform',
    Icon: LeafIcon,
    iconCls: 'platform',
    title: 'Proceed on Zero Bills',
    sub: 'Complete the project securely on the platform',
    points: [
      '5% Platform Discount',
      'Dedicated Project Support',
      'Secure & Protected Payments',
      'Zero Fraud Risk + Dispute Protection',
    ],
    button: 'Proceed on Platform',
  },
  {
    key: 'outside',
    Icon: WhatsAppIcon,
    iconCls: 'whatsapp',
    title: 'Continue Outside Zero Bills',
    sub: 'Manage the Deal & Vendor independently',
    points: [
      'Direct Vendor Contact',
      'Discuss Terms Directly',
      'No Platform Fees',
      'Manage Payments & Delivery Directly',
    ],
    button: 'Get Vendor Contact',
  },
];

/* "How would you like to proceed?" popup */
export default function B2BFinalizeModal({ onClose, onPlatform, onOutside }) {
  const handlers = { platform: onPlatform, outside: onOutside };

  return (
    <div className="b2b-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="b2b-modal b2b-final" role="dialog" aria-modal="true" aria-label="How would you like to proceed?">
        <div className="b2b-modal-head">
          <div>
            <h2 className="b2b-modal-title big">How would you like to proceed?</h2>
            <p className="b2b-modal-sub big">Choose how you’d like to finalize this vendor.</p>
          </div>
          <button type="button" className="b2b-modal-close" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <div className="b2b-final-grid">
          {options.map(({ key, Icon, iconCls, title, sub, points, button }) => (
            <section key={key} className="b2b-final-card">
              <div className="b2b-row">
                <span className={`b2b-final-icon ${iconCls}`}><Icon /></span>
                <div className="b2b-row-text">
                  <b>{title}</b>
                  <small>{sub}</small>
                </div>
              </div>

              <ul className="b2b-final-list">
                {points.map((p) => <li key={p}>{p}</li>)}
              </ul>

              <div className="b2b-sep" />

              <button type="button" className="vm-btn solid wide b2b-final-btn" onClick={handlers[key]}>
                {button}
                <span className="vm-btn-arrow"><ChevronRightIcon /></span>
              </button>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
