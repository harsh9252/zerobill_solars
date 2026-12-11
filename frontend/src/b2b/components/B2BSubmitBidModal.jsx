import React, { useState, useRef, useEffect } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import CustomDropdown from '../../components/CustomDropdown';
import { CloseIcon, BoltIcon, UploadIcon } from './B2BIcons';
import { getCategories } from '../../api/public.js';
import { formatINR } from '../../utils/formatters.js';

const DEFAULT_BRANDS = ['Waaree Energies', 'Luminous', 'Adani Solar', 'Tata Power Solar', 'Polycab', 'Havells', 'Other'];

/* Submit Bid / Edit Bid popup
   products: [{ name, qty, unit }]
   initial:  [{ brand, price }] (edit ke liye) */
export default function B2BSubmitBidModal({
  title = 'Submit Bid',
  subtitle,
  products = [],
  initial,
  initialNotes = '',
  submitting = false,
  serverError = '',
  onClose,
  onSubmit,
}) {
  const [rows, setRows] = useState(
    products.map((_, i) => ({
      brand: initial?.[i]?.brand || '',
      price: initial?.[i]?.price || '',
    }))
  );
  const [notes, setNotes] = useState(initialNotes);
  const [files, setFiles] = useState([]);
  const [brandOptions, setBrandOptions] = useState(
    DEFAULT_BRANDS.map((b) => ({ value: b, label: b }))
  );
  const fileRef = useRef(null);

  useEffect(() => {
    Promise.all([
      getCategories('panel_brand').catch(() => []),
      getCategories('inverter_brand').catch(() => []),
      getCategories('cable_brand').catch(() => []),
    ]).then(([p, inv, cab]) => {
      const merged = [...(p || []), ...(inv || []), ...(cab || [])].map((c) => c.label).filter(Boolean);
      const unique = [...new Set([...merged, ...DEFAULT_BRANDS])];
      setBrandOptions(unique.map((b) => ({ value: b, label: b })));
    });
  }, []);

  const setRow = (i, patch) =>
    setRows((list) => list.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const estimate = (i) => (Number(rows[i]?.price) || 0) * Number(products[i]?.qty || 0);
  const total = products.reduce((sum, _, i) => sum + estimate(i), 0);
  const canSubmit = products.length > 0 && rows.every((r) => r.brand && Number(r.price) > 0) && !submitting;

  const handleFiles = (e) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    setFiles(Array.from(e.target.files).filter((f) => f.size <= maxSize));
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    const items = products.map((p, i) => ({
      name: p.name,
      qty: Number(p.qty || 1),
      unit: p.unit || 'Unit',
      brand: rows[i].brand,
      unitPrice: Number(rows[i].price),
    }));
    onSubmit({ total, rows, items, notes: notes.trim(), files });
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

        {serverError && <p style={{ color: '#dc2626', fontSize: '12px', margin: '0 0 8px' }}>{serverError}</p>}

        {products.map((p, i) => (
          <section key={`${p.name}-${i}`} className="b2b-section">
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
              value={rows[i]?.brand || ''}
              onChange={(v) => setRow(i, { brand: v })}
            />

            <div className="b2b-field">
              <span className="b2b-label">Add Per Unit Price</span>
              <div className="b2b-input-wrap">
                <span className="b2b-rupee">₹</span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="eg: 8000"
                  value={rows[i]?.price || ''}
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
          {submitting ? 'Submitting...' : title}
        </button>
      </div>
    </div>
  );
}
