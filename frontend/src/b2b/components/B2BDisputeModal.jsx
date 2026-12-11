import React, { useState, useRef, useEffect } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import CustomDropdown from '../../components/CustomDropdown';
import { CloseIcon, ArrowRightIcon, UploadIcon } from './B2BIcons';
import { getCategories } from '../../api/public.js';
import { disputeB2bOrder } from '../../api/b2b.js';

const DEFAULT_DISPUTE_REASONS = [
  'Work not completed',
  'Poor quality of work',
  'Payment issue',
  'Delay in delivery',
  'Other',
];

/* Raise a Dispute popup */
export default function B2BDisputeModal({ project, onClose, onSubmit }) {
  const [reason, setReason] = useState('');
  const [desc, setDesc] = useState('');
  const [files, setFiles] = useState([]);
  const [reasons, setReasons] = useState(
    DEFAULT_DISPUTE_REASONS.map((r) => ({ value: r, label: r }))
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    getCategories('dlp_reason')
      .then((cats) => {
        if (Array.isArray(cats) && cats.length) {
          setReasons([
            ...DEFAULT_DISPUTE_REASONS.map((r) => ({ value: r, label: r })),
            ...cats.map((c) => ({ value: c.label, label: c.label })),
          ].filter((v, idx, arr) => arr.findIndex((x) => x.value === v.value) === idx));
        }
      })
      .catch(() => {});
  }, []);

  const handleFiles = (e) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    setFiles(Array.from(e.target.files).filter((f) => f.size <= maxSize));
  };

  const handleSubmit = async () => {
    if (!reason || submitting) return;
    const orderId = project?.orderId || project?.id;
    if (!orderId) return;
    try {
      setSubmitting(true);
      setError('');
      await disputeB2bOrder(orderId, {
        reason,
        description: desc.trim(),
        files,
      });
      onSubmit({ project, reason, desc: desc.trim(), files });
    } catch (err) {
      setError(err.message || 'Failed to submit dispute');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="b2b-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="b2b-modal b2b-report" role="dialog" aria-modal="true" aria-label="Raise a Dispute">
        <div className="b2b-modal-head">
          <div>
            <h2 className="b2b-modal-title">Raise a Dispute</h2>
            <p className="b2b-modal-sub">{project.title || project.category}</p>
          </div>
          <button type="button" className="b2b-modal-close" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        {error && <p style={{ color: '#dc2626', fontSize: '12px', margin: '0 0 8px' }}>{error}</p>}

        <CustomDropdown
          label="Dispute Reason"
          placeholder="Select"
          options={reasons}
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

        <div className="b2b-field">
          <span className="b2b-label">Add Supportive Evidence</span>
          <button type="button" className="b2b-upload" onClick={() => fileRef.current?.click()}>
            <span className="b2b-upload-icon"><UploadIcon /></span>
            <b>Tap to upload</b>
            <small>Supports PDF, JPG, PNG up to 10MB</small>
            {files.length > 0 && <small className="b2b-upload-files">{files.map((f) => f.name).join(', ')}</small>}
          </button>
          <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" multiple hidden onChange={handleFiles} />
        </div>

        <button type="button" className="vm-btn solid wide b2b-submit" onClick={handleSubmit} disabled={!reason || submitting}>
          {submitting ? 'Submitting...' : 'Submit'}
          {!submitting && <span className="b2b-submit-arrow"><ArrowRightIcon /></span>}
        </button>
      </div>
    </div>
  );
}
