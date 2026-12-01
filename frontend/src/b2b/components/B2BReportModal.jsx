import React, { useState } from 'react';
import '../styles/B2BDashboard.css';
import { CloseIcon, ArrowRightIcon } from './B2BIcons';
import CustomDropdown from '../../components/CustomDropdown';
import { reportReasons } from './b2bMarketData';

// CustomDropdown ko { value, label } options chahiye
const reasonOptions = reportReasons.map((r) => ({ value: r, label: r }));

/* Report Post popup */
export default function B2BReportModal({ post, onClose, onSubmit }) {
  const [reason, setReason] = useState('');
  const [desc, setDesc] = useState('');

  const handleSubmit = () => {
    if (!reason) return;
    // TODO: API - report bhejein (post.id, reason, desc)
    if (onSubmit) onSubmit({ post, reason, desc: desc.trim() });
    onClose();
  };

  return (
    <div className="b2b-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="b2b-modal b2b-report" role="dialog" aria-modal="true" aria-label="Report Post">
        <div className="b2b-modal-head">
          <h2 className="b2b-modal-title">Report Post</h2>
          <button type="button" className="b2b-modal-close" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <CustomDropdown
          label="Report Reason"
          placeholder="Select"
          options={reasonOptions}
          value={reason}
          onChange={setReason}
        />

        <label className="b2b-field">
          <span className="b2b-label">Description</span>
          <textarea
            className="b2b-textarea"
            placeholder="Explain us here..."
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </label>

        <button type="button" className="vm-btn solid wide b2b-submit" onClick={handleSubmit} disabled={!reason}>
          Submit
          <span className="b2b-submit-arrow"><ArrowRightIcon /></span>
        </button>
      </div>
    </div>
  );
}