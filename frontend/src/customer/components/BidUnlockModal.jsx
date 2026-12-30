import React, { useState, useEffect } from 'react';
import { useSetting } from '../../hooks/useSettings.js';
import Spinner from '../../components/Spinner.jsx';
import '../styles/BidUnlockModal.css';

/**
 * Modal for unlocking all bids on a requirement
 * Shows dynamic bid unlock fee from API
 * 
 * Props:
 * - isOpen: boolean - show/hide modal
 * - onClose: function - close modal
 * - onConfirm: function - confirm unlock (may trigger payment flow)
 * - selectedBidId: optional - ID of bid to unlock (if unlocking single bid)
 */
export default function BidUnlockModal({ isOpen, onClose, onConfirm, selectedBidId = null }) {
  const { value: bidUnlockFee, loading } = useSetting('bid_unlock_fee');
  const [agreed, setAgreed] = useState(false);

  if (!isOpen) return null;

  const fee = bidUnlockFee || 200; // Default fallback
  const title = selectedBidId ? 'Unlock This Bid' : 'Unlock All Bids';
  const description = selectedBidId 
    ? 'Pay to view full details of this vendor proposal'
    : 'Pay to view complete details of all vendor proposals. Compare all options before deciding.';

  const handleConfirm = () => {
    if (agreed) {
      onConfirm?.(fee);
    }
  };

  return (
    <div className="bid-unlock-overlay">
      <div className="bid-unlock-modal">
        {/* Header */}
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button className="modal-close" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="modal-content">
          <p className="modal-description">{description}</p>

          {/* Fee Box */}
          <div className="fee-box">
            <div className="fee-label">Unlock Fee</div>
            <div className="fee-amount">
              <span className="currency">₹</span>
              <span className="amount">{loading ? '...' : fee}</span>
            </div>
            <p className="fee-note">One-time payment. Access valid for 30 days.</p>
          </div>

          {/* Benefits */}
          <div className="benefits">
            <h3 className="benefits-title">What you'll get:</h3>
            <ul className="benefits-list">
              <li className="benefit-item">
                <span className="benefit-icon">✓</span>
                <span className="benefit-text">View complete pricing breakdown</span>
              </li>
              <li className="benefit-item">
                <span className="benefit-icon">✓</span>
                <span className="benefit-text">Compare all vendor proposals side-by-side</span>
              </li>
              <li className="benefit-item">
                <span className="benefit-icon">✓</span>
                <span className="benefit-text">Make informed decision</span>
              </li>
              <li className="benefit-item">
                <span className="benefit-icon">✓</span>
                <span className="benefit-text">24-hour customer support</span>
              </li>
            </ul>
          </div>

          {/* Agreement Checkbox */}
          <label className="agreement-checkbox">
            <input 
              type="checkbox" 
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
            />
            <span className="checkbox-label">
              I agree to pay ₹{fee} to unlock all bids
            </span>
          </label>
        </div>

        {/* Footer Actions */}
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button 
            className="btn-unlock" 
            onClick={handleConfirm}
            disabled={!agreed || loading}
          >
            {loading ? <Spinner size="sm" inline light label="Processing..." /> : 'Proceed to Payment'}
          </button>
        </div>
      </div>
    </div>
  );
}
