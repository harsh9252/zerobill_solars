import React from 'react';
import '../styles/B2BMyMarketplace.css';
import { CheckBigIcon } from './B2BIcons';

/* Full screen green success (Bid Submitted / Payment / Dispute ...) */
export default function B2BSuccessScreen({ title, text, buttonLabel, onClick, Icon = CheckBigIcon }) {
  return (
    <div className="b2b-success" role="dialog" aria-modal="true" aria-label={title}>
      <div className="b2b-success-ring">
        <div className="b2b-success-circle"><Icon /></div>
      </div>
      <h2 className="b2b-success-title">{title}</h2>
      {text && <p className="b2b-success-text">{text}</p>}
      <button type="button" className="b2b-success-btn" onClick={onClick}>
        {buttonLabel}
      </button>
    </div>
  );
}