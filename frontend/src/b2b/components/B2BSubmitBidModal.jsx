import React, { useState, useRef } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import CustomDropdown from '../../components/CustomDropdown';
import { CloseIcon, BoltIcon, UploadIcon } from './B2BIcons';
import { brandOptions, formatINR } from './b2bOpportunityData';

/* Submit Bid / Edit Bid popup
   products: [{ name, qty, unit }]
   initial:  [{ brand, price }] (edit ke liye) */
export default function B2BSubmitBidModal({
  title = 'Submit Bid',
  subtitle,
  products,
  initial,
  onClose,
  onSubmit,
}) {
  const [rows, setRows] = useState(
    products.map((_, i) => ({
      brand: initial?.[i]?.brand || '',
      price: initial?.[i]?.price || '',
    }))
  );
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState([]);
  const fileRef = useRef(null);

  const setRow = (i, patch) =>
    setRows((list) => list.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const estimate = (i) => (Number(rows[i].price) || 0) * products[i].qty;
  const total = products.reduce((sum, _, i) => sum + estimate(i), 0);
  const canSubmit = rows.every((r) => r.brand && Number(r.price) > 0);

  const handleFiles = (e) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    setFiles(Array.from(e.target.files).filter((f) => f.size <= maxSize));
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    // TODO: API - bid submit karein (rows, notes, files)
    onSubmit({ total, rows, notes: notes.trim(), files });
  };

  return (
    <div className="b2b-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="b2b-modal b2b-bid" role="dialog" aria-modal="true" aria-label={title}>
        <div className="b2b-modal-head">
          <div>
            <h2 className="b2b-modal-title">{title}</h2>
            {subtitle && <p className="b2b-modal-sub">{subtitle}</p>}
          </div>
          <button type="button" className="b2b-modal-close" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        {products.map((p, i) => (
          <section key={p.name} className="b2b-section">
            <p className="b2b-section-label">PRODUCT REQUIRED</p>
            <div className="b2b-row">
              <span className="b2b-icon-box"><BoltIcon /></span>
              <div className="b2b-row-text">
                <b>{p.name}</b>
                <small>{p.qty} {p.unit}</small>
              </div>
            </div>

            <CustomDropdown
              label="Select Brand"
              placeholder="eg: Luminous"
              options={brandOptions}
              value={rows[i].brand}
              onChange={(v) => setRow(i, { brand: v })}
            />

            <div className="b2b-field">
              <span className="b2b-label">Add Per Unit Price</span>
              <div className="b2b-input-wrap">
                <span className="b2b-rupee">₹</span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="eg: 8,000"
                  value={rows[i].price}
                  onChange={(e) => setRow(i, { price: e.target.value.replace(/\D/g, '') })}
                />
              </div>
            </div>

            <p className="b2b-est">~ESTIMATED TOTAL : {formatINR(estimate(i))}</p>
          </section>
        ))}

        <div className="b2b-field">
          <span className="b2b-section-label">UPLOAD DOCUMENTS</span>
          <button type="button" className="b2b-upload" onClick={() => fileRef.current?.click()}>
            <span className="b2b-upload-icon"><UploadIcon /></span>
            <b>Tap to upload</b>
            <small>Supports PDF, JPG, PNG up to 10MB</small>
            {files.length > 0 && <small className="b2b-upload-files">{files.map((f) => f.name).join(', ')}</small>}
          </button>
          <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" multiple hidden onChange={handleFiles} />
        </div>

        <div className="b2b-field">
          <span className="b2b-section-label">ADDITIONAL NOTES</span>
          <textarea
            className="b2b-textarea"
            placeholder="Anything else vendors should know? (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <button type="button" className="vm-btn solid wide b2b-submit" onClick={handleSubmit} disabled={!canSubmit}>
          {title}
        </button>
      </div>
    </div>
  );
}
