import React from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import { CloseIcon, TrashIcon } from './B2BIcons';

/* Delete post / bid confirm popup */
export default function B2BDeleteModal({
  post,
  title = 'Are you sure want to Delete Your Post ?',
  text = "Deleted Post can't be restore, Take Your Decision Wisely.",
  onClose,
  onConfirm,
}) {
  return (
    <div className="b2b-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="b2b-modal b2b-delete" role="dialog" aria-modal="true" aria-label="Delete">
        <button type="button" className="b2b-modal-close b2b-delete-close" aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </button>

        <span className="b2b-delete-icon"><TrashIcon /></span>
        <h2 className="b2b-delete-title">{title}</h2>
        <p className="b2b-delete-text">{text}</p>

        <div className="b2b-delete-actions">
          <button type="button" className="vm-btn outline" onClick={onClose}>No</button>
          <button type="button" className="vm-btn solid" onClick={() => onConfirm && onConfirm(post)}>
            Yes, Delete
          </button>
        </div>
      </div>
    </div>
  );
}
