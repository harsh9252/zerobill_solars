import React from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BPostFlow.css';
import { CloseIcon, DocIcon, BagIcon } from './B2BIcons';

const options = [
  { key: 'requirement', label: 'Post Your Requirement', Icon: DocIcon },
  { key: 'post', label: 'Create Available/Wanted Post', Icon: BagIcon },
];

/* "Select Your Next Action" popup */
export default function B2BPostChooser({ onClose, onSelect }) {
  return (
    <div className="b2b-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="b2b-modal b2b-chooser" role="dialog" aria-modal="true" aria-label="Select Your Next Action">
        <div className="b2b-modal-head">
          <div>
            <h2 className="b2b-modal-title big">Select Your Next Action</h2>
            <p className="b2b-modal-sub">Post or Create New Post</p>
          </div>
          <button type="button" className="b2b-modal-close" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <div className="b2b-chooser-grid">
          {options.map(({ key, label, Icon }) => (
            <button key={key} type="button" className="b2b-chooser-card" onClick={() => onSelect(key)}>
              <span className="b2b-chooser-icon"><Icon /></span>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}