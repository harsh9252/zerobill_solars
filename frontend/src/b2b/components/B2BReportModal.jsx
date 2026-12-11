import React, { useState, useEffect } from 'react';
import '../styles/B2BDashboard.css';
import { CloseIcon, ArrowRightIcon } from './B2BIcons';
import CustomDropdown from '../../components/CustomDropdown';
import { getCategories } from '../../api/public.js';
import { reportB2bItem } from '../../api/b2b.js';

const DEFAULT_REPORT_REASONS = [
  'Spam or misleading',
  'Inappropriate content',
  'Fake listing',
  'Wrong price or details',
  'Other',
];

/* Report Post / Project popup */
export default function B2BReportModal({
  post,
  targetType = 'listing',
  title = 'Report Post',
  subtitle,
  onClose,
  onSubmit,
}) {
  const [reason, setReason] = useState('');
  const [desc, setDesc] = useState('');
  const [reasonOptions, setReasonOptions] = useState(
    DEFAULT_REPORT_REASONS.map((r) => ({ value: r, label: r }))
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getCategories('report_reason')
      .then((cats) => {
        if (Array.isArray(cats) && cats.length) {
          setReasonOptions(cats.map((c) => ({ value: c.label, label: c.label })));
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async () => {
    if (!reason || submitting) return;
    try {
      setSubmitting(true);
      setError('');
      await reportB2bItem({
        targetType,
        targetId: post?.id,
        reason,
        details: desc.trim(),
      });
      if (onSubmit) onSubmit({ post, reason, desc: desc.trim() });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="b2b-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="b2b-modal b2b-report" role="dialog" aria-modal="true" aria-label={title}>
        <div className="b2b-modal-head">
          <div>
            <h2 className="b2b-modal-title">{title}</h2>
            {subtitle && <p className="b2b-modal-sub">{subtitle}</p>}
          </div>
          <button type="button" className="b2b-modal-close" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        {error && <p style={{ color: '#dc2626', fontSize: '12px', margin: '0 0 8px' }}>{error}</p>}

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

        <button type="button" className="vm-btn solid wide b2b-submit" onClick={handleSubmit} disabled={!reason || submitting}>
          {submitting ? 'Submitting...' : 'Submit'}
          {!submitting && <span className="b2b-submit-arrow"><ArrowRightIcon /></span>}
        </button>
      </div>
    </div>
  );
}
