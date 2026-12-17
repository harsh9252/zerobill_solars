import React, { useState, useRef, useEffect, useCallback } from 'react';
import CustomDropdown from '../../components/CustomDropdown';
import { AuthImage } from '../../components/AuthImage.jsx';
import { fetchAuthorizedFileUrl } from '../../api/client.js';
import { getCategories } from '../../api/public.js';
import { getRequirementFileUrl } from '../../api/customer.js';
import {
  getOpportunity,
  createBid,
  updateBid,
  withdrawBid,
  saveOpportunity,
  unsaveOpportunity,
  reportOpportunity,
  replyInfoRequest,
  getBidFileUrl,
} from '../../api/bids.js';
import '../styles/VendorMain.css';
import '../styles/VendorReview.css';
import '../styles/VendorResponsive.css';

/* ---------- Icons ---------- */
const Svg = ({ children, fill = 'none' }) => (
  <svg viewBox="0 0 24 24" fill={fill} xmlns="http://www.w3.org/2000/svg">{children}</svg>
);
const ArrowLeftIcon = () => (
  <Svg><path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></Svg>
);
const DotsIcon = () => (
  <Svg fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></Svg>
);
const BookmarkIcon = ({ filled }) => (
  <Svg fill={filled ? 'currentColor' : 'none'}><path d="M6 4h12v17l-6-4-6 4V4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></Svg>
);
const PinIcon = () => (
  <Svg><path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="12" cy="9.5" r="2.5" stroke="currentColor" strokeWidth="1.8" /></Svg>
);
const GridIcon = () => (
  <Svg><rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" /><path d="M4 9.5h16M4 14.5h16M9.5 4v16M14.5 4v16" stroke="currentColor" strokeWidth="1.6" /></Svg>
);
const HomeIcon = () => (
  <Svg><path d="M4 10.5L12 4l8 6.5V19a1 1 0 01-1 1H5a1 1 0 01-1-1v-8.5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M9.5 20v-6h5v6" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></Svg>
);
const DocIcon = () => (
  <Svg><path d="M7 3h7l4 4v14H7V3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M10 12h5M10 16h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></Svg>
);
const CalendarIcon = () => (
  <Svg><rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth="1.8" /><path d="M4 10h16M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></Svg>
);
const ShieldIcon = () => (
  <Svg><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></Svg>
);
const ShieldCheckIcon = () => (
  <Svg><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></Svg>
);
const ClockIcon = () => (
  <Svg><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" /><path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></Svg>
);
const EditIcon = () => (
  <Svg><path d="M4 20h4L19 9l-4-4L4 16v4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M13 7l4 4" stroke="currentColor" strokeWidth="1.8" /></Svg>
);
const TrashIcon = () => (
  <Svg><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></Svg>
);
const HelpIcon = () => (
  <Svg><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" /><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2M12 17v.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></Svg>
);
const TrophyIcon = () => (
  <Svg fill="currentColor"><path d="M7 4h10v4a5 5 0 01-10 0V4zM4 5h3v3a3 3 0 01-3-3zM17 5h3a3 3 0 01-3 3V5zM11 13h2v3h3v2H8v-2h3v-3z" /></Svg>
);
const CloseIcon = () => (
  <Svg fill="currentColor"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm4.2 12.8l-1.4 1.4L12 13.4l-2.8 2.8-1.4-1.4 2.8-2.8-2.8-2.8 1.4-1.4 2.8 2.8 2.8-2.8 1.4 1.4-2.8 2.8 2.8 2.8z" /></Svg>
);
const XSmallIcon = () => (
  <Svg><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></Svg>
);
const UploadIcon = () => (
  <Svg><path d="M12 16V5M7.5 9.5L12 5l4.5 4.5M5 19h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></Svg>
);
const CheckIcon = () => (
  <Svg><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></Svg>
);
const ArrowRightIcon = () => (
  <Svg><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></Svg>
);

const DEFAULT_PANELS = ['Adani 545W', 'Waaree 540W', 'Tata 450W'];
const DEFAULT_INVERTERS = ['Growaat', 'Havells', 'Luminous'];
const DEFAULT_CABLES = ['Polycab', 'Havells', 'KEI'];
const DEFAULT_BATTERIES = ['Luminous', 'Exide', 'Amaron', 'Tata Green', 'Livguard'];
const DEFAULT_WARRANTIES = ['1 Year', '2 Years', '5 Years', '10 Years', '25 Years'];
const DEFAULT_INSTALLS = ['1 Week', '2 Weeks', '3 Weeks', '4 Weeks', '6 Weeks'];
const DEFAULT_REPORT_REASONS = ['Fake / spam project', 'Incorrect details', 'Inappropriate content', 'Other'];

function formatInrShort(amount) {
  const n = Number(amount || 0);
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n >= 100000) return `₹${(n / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  return `₹${n.toLocaleString('en-IN')}`;
}

function formatDeadlineCountdown(deadline) {
  if (!deadline) return null;
  const diff = new Date(deadline).getTime() - Date.now();
  if (diff <= 0) return 'Bidding deadline passed';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (days > 0) return `${days}d ${hours}h left to bid`;
  return `${hours}h ${mins}m left to bid`;
}

/* ---------- Small pieces ---------- */
function Modal({ title, subtitle, onClose, children, footer, wide }) {
  return (
    <div className="vr-overlay" onClick={onClose}>
      <div className={`vr-modal ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="vr-modal-head">
          <div>
            <h2 className="vr-modal-title">{title}</h2>
            {subtitle && <p className="vr-modal-sub">{subtitle}</p>}
          </div>
          <button type="button" className="vr-modal-close" onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </div>
        <div className="vr-modal-body">
          {children}
        </div>
        {footer && (
          <div className="vr-modal-footer">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

function Select({ label, placeholder, options, value, onChange, error }) {
  const opts = options.map((o) =>
    typeof o === 'string' ? { value: o, label: o, name: o, text: o, title: o } : o
  );
  const handleChange = (v) => {
    if (v && v.target) onChange(v.target.value);
    else if (v && typeof v === 'object') onChange(v.value ?? v.label ?? '');
    else onChange(v);
  };
  return (
    <div className="vr-field">
      <span className="vr-label">{label}</span>
      <CustomDropdown options={opts} value={value} onChange={handleChange} placeholder={placeholder} />
      {error && <small style={{ color: '#dc2626', fontSize: '11px' }}>{error}</small>}
    </div>
  );
}

function SubmitBidModal({ detail, options, onClose, onSubmit, initial, title = 'Submit Bid', submitting = false, serverError = '' }) {
  const requiresBattery = Boolean(detail?.includesBattery);
  const [form, setForm] = useState(
    initial || {
      panel: '',
      inverter: '',
      cable: '',
      battery: '',
      warranty: '',
      install: '',
      price: '',
      subsidy: '',
      emi: false,
      financingAssist: false,
      notes: '',
      files: [],
    }
  );
  const [errors, setErrors] = useState({});
  const fileRef = useRef(null);
  const set = (k) => (v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  const handleConfirm = () => {
    const nextErr = {};
    if (!form.panel?.trim()) nextErr.panel = 'Panel brand is required';
    if (!form.inverter?.trim()) nextErr.inverter = 'Inverter brand is required';
    if (!form.cable?.trim()) nextErr.cable = 'Cable brand is required';
    if (requiresBattery && !form.battery?.trim()) nextErr.battery = 'Battery brand is required';
    if (!form.price || Number(form.price) <= 0) nextErr.price = 'Enter valid bidding price';

    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }
    onSubmit(form);
  };

  return (
    <Modal 
      title={title} 
      subtitle={`${detail.title} • ${detail.city || detail.state || ''}`} 
      onClose={onClose} 
      wide
      footer={
        <button type="button" className="vm-btn solid wide" disabled={submitting} onClick={handleConfirm}>
          {submitting ? 'Submitting...' : title}
        </button>
      }
    >
      {serverError && (
        <div style={{ padding: '8px 12px', background: '#fef2f2', color: '#b91c1c', borderRadius: '8px', fontSize: '12px' }}>
          {serverError}
        </div>
      )}

      <div className="vr-grid-3">
        <Select label="Panel Brand *" placeholder="e.g. Adani 545W" options={options.panels} value={form.panel} onChange={set('panel')} error={errors.panel} />
        <Select label="Inverter Brand *" placeholder="e.g. Growaat" options={options.inverters} value={form.inverter} onChange={set('inverter')} error={errors.inverter} />
        <Select label="Cable Brand *" placeholder="e.g. Polycab" options={options.cables} value={form.cable} onChange={set('cable')} error={errors.cable} />
      </div>

      {requiresBattery && (
        <Select label="Battery Brand / Make *" placeholder="Select battery brand" options={options.batteries} value={form.battery} onChange={set('battery')} error={errors.battery} />
      )}

      <div className="vr-grid-2">
        <Select label="Total Warranty" placeholder="In Years" options={options.warranties} value={form.warranty} onChange={set('warranty')} />
        <Select label="Total Installation est." placeholder="In Weeks" options={options.installs} value={form.install} onChange={set('install')} />
      </div>

      <div className="vr-field">
        <span className="vr-label">Upload Proposal / Specification Documents</span>
        <button type="button" className="vr-upload" onClick={() => fileRef.current && fileRef.current.click()}>
          <span className="vr-upload-icon"><UploadIcon /></span>
          <span>
            <b>{form.files?.length ? `${form.files.length} file(s) selected` : 'Tap to upload'}</b>
            <small>Supports PDF, JPG, PNG up to 10MB</small>
          </span>
        </button>
        {form.files?.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
            {form.files.map((f, idx) => (
              <span key={idx} className="vr-tag">
                {f.name}
                <button
                  type="button"
                  onClick={() => set('files')(form.files.filter((_, i) => i !== idx))}
                  aria-label="Remove file"
                >
                  <XSmallIcon />
                </button>
              </span>
            ))}
          </div>
        )}
        <input
          ref={fileRef}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png"
          hidden
          onChange={(e) => {
            const picked = Array.from(e.target.files || []);
            if (picked.length) set('files')([...(form.files || []), ...picked]);
            e.target.value = '';
          }}
        />
      </div>

      <div className="vr-grid-2">
        <label className="vr-field">
          <span className="vr-label">Project Price *</span>
          <span className="vr-input-wrap">
            <span className="vr-rupee">₹</span>
            <input
              className="vr-input"
              inputMode="numeric"
              placeholder="Enter Bidding Price"
              value={form.price}
              onChange={(e) => set('price')(e.target.value.replace(/\D/g, ''))}
            />
          </span>
          {errors.price && <small style={{ color: '#dc2626', fontSize: '11px' }}>{errors.price}</small>}
        </label>
        <label className="vr-field">
          <span className="vr-label">Estimated Subsidy Amount</span>
          <span className="vr-input-wrap">
            <span className="vr-rupee">₹</span>
            <input
              className="vr-input"
              inputMode="numeric"
              placeholder="Enter Subsidy Price"
              value={form.subsidy}
              onChange={(e) => set('subsidy')(e.target.value.replace(/\D/g, ''))}
            />
          </span>
        </label>
      </div>

      <label className="vr-field">
        <span className="vr-label">Proposal Notes (optional)</span>
        <textarea
          className="vr-textarea"
          placeholder="Add warranty breakdown, payment terms or technical notes..."
          value={form.notes || ''}
          onChange={(e) => set('notes')(e.target.value)}
        />
      </label>

      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        <label className="vr-check">
          <input type="checkbox" checked={form.emi} onChange={(e) => set('emi')(e.target.checked)} />
          <span className="vr-check-box" />
          EMI Payment Available
        </label>
        <label className="vr-check">
          <input type="checkbox" checked={Boolean(form.financingAssist)} onChange={(e) => set('financingAssist')(e.target.checked)} />
          <span className="vr-check-box" />
          Loan / Financing Assistance
        </label>
      </div>
    </Modal>
  );
}

/* AMC bid popup (submit + edit) */
function AmcBidModal({ detail, onClose, onSubmit, initial, title = 'Submit AMC Bid', submitting = false, serverError = '' }) {
  const duration = detail.duration || `${detail.amcDurationMonths || 12} Months`;
  const months = detail.amcDurationMonths || parseInt(duration, 10) || 12;

  const [visits, setVisits] = useState(initial ? String(initial.visits || '') : (detail.amcVisitsPerYear ? String(detail.amcVisitsPerYear) : ''));
  const [monthly, setMonthly] = useState(initial ? String(initial.monthly || '') : '');
  const [coverageText, setCoverageText] = useState('');
  const [tags, setTags] = useState(initial ? initial.coverage || [] : (Array.isArray(detail.amcCoverage) ? detail.amcCoverage : []));
  const [responseTime, setResponseTime] = useState(initial ? (initial.responseTime || '') : 'Within 24 hours');
  const [partsIncluded, setPartsIncluded] = useState(initial ? Boolean(initial.partsIncluded) : false);
  const [terms, setTerms] = useState(initial ? (initial.terms || '') : '');
  const [errorMsg, setErrorMsg] = useState('');

  const full = monthly ? String(Number(monthly) * months) : '';

  const addTag = () => {
    const t = coverageText.trim().replace(/,$/, '');
    if (t && !tags.includes(t)) setTags((l) => [...l, t]);
    setCoverageText('');
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  const handleConfirm = () => {
    if (!visits || parseInt(visits, 10) <= 0) {
      setErrorMsg('Enter total visits per year');
      return;
    }
    if (!monthly || Number(monthly) <= 0) {
      setErrorMsg('Enter valid monthly payment');
      return;
    }
    setErrorMsg('');
    onSubmit({
      duration,
      months,
      visits: parseInt(visits, 10),
      monthly: Number(monthly),
      full: Number(full),
      coverage: tags,
      responseTime: responseTime.trim() || undefined,
      partsIncluded,
      terms: terms.trim() || undefined,
    });
  };

  return (
    <Modal 
      title={title} 
      subtitle={`${detail.title} • ${detail.city || detail.state || ''}`} 
      onClose={onClose}
      footer={
        <button type="button" className="vm-btn solid wide" disabled={submitting} onClick={handleConfirm}>
          {submitting ? 'Submitting...' : title === 'Submit AMC Bid' ? 'Submit Bid' : 'Update Bid'}
        </button>
      }
    >
      {(serverError || errorMsg) && (
        <div style={{ padding: '8px 12px', background: '#fef2f2', color: '#b91c1c', borderRadius: '8px', fontSize: '12px' }}>
          {serverError || errorMsg}
        </div>
      )}

      <label className="vr-field">
        <span className="vr-label">Contract Duration</span>
        <span className="vr-input-wrap disabled">
          <input className="vr-input" value={duration} readOnly />
        </span>
      </label>

      <label className="vr-field">
        <span className="vr-label">Total Visit Per Year *</span>
        <span className="vr-input-wrap">
          <input
            className="vr-input"
            inputMode="numeric"
            placeholder="eg: 6"
            value={visits}
            onChange={(e) => setVisits(e.target.value.replace(/\D/g, ''))}
          />
        </span>
      </label>

      <div className="vr-grid-2">
        <label className="vr-field">
          <span className="vr-label">Monthly Payment *</span>
          <span className="vr-input-wrap">
            <span className="vr-rupee">₹</span>
            <input
              className="vr-input"
              inputMode="numeric"
              placeholder="eg: 2000"
              value={monthly}
              onChange={(e) => setMonthly(e.target.value.replace(/\D/g, ''))}
            />
          </span>
        </label>
        <label className="vr-field">
          <span className="vr-label">Estimated Full Payment</span>
          <span className="vr-input-wrap disabled">
            <span className="vr-rupee">₹</span>
            <input className="vr-input" placeholder="eg: 24,000" value={full ? Number(full).toLocaleString('en-IN') : ''} readOnly />
          </span>
        </label>
      </div>

      <label className="vr-field">
        <span className="vr-label">Coverage (press Enter to add)</span>
        <span className="vr-input-wrap">
          <input
            className="vr-input"
            placeholder="eg: Panel Cleaning, Inverter Check"
            value={coverageText}
            onChange={(e) => setCoverageText(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={addTag}
          />
        </span>
      </label>

      {tags.length > 0 && (
        <div className="vr-tags">
          {tags.map((t) => (
            <span key={t} className="vr-tag">
              {t}
              <button type="button" onClick={() => setTags((l) => l.filter((x) => x !== t))} aria-label={`Remove ${t}`}>
                <XSmallIcon />
              </button>
            </span>
          ))}
        </div>
      )}

      <label className="vr-field">
        <span className="vr-label">Response Time</span>
        <span className="vr-input-wrap">
          <input
            className="vr-input"
            placeholder="eg: Within 24 hours"
            value={responseTime}
            onChange={(e) => setResponseTime(e.target.value)}
          />
        </span>
      </label>

      <label className="vr-check" style={{ marginBottom: '10px' }}>
        <input type="checkbox" checked={partsIncluded} onChange={(e) => setPartsIncluded(e.target.checked)} />
        <span className="vr-check-box" />
        Consumables / Spare Parts Included
      </label>

      <label className="vr-field">
        <span className="vr-label">AMC Terms &amp; Exclusions (optional)</span>
        <textarea
          className="vr-textarea"
          placeholder="Specify SLA, visit schedule, or exclusions..."
          value={terms}
          onChange={(e) => setTerms(e.target.value)}
        />
      </label>
    </Modal>
  );
}

function ReportModal({ detail, reasons, onClose, onSubmit, submitting = false }) {
  const [reason, setReason] = useState('');
  const [desc, setDesc] = useState('');
  const [err, setErr] = useState('');

  return (
    <Modal title="Report Project" subtitle={detail?.title || ''} onClose={onClose}>
      {err && <p style={{ color: '#dc2626', fontSize: '12px', margin: 0 }}>{err}</p>}
      <Select label="Report Reason *" placeholder="Select" options={reasons} value={reason} onChange={(v) => { setReason(v); setErr(''); }} />
      <label className="vr-field">
        <span className="vr-label">Description</span>
        <textarea className="vr-textarea" placeholder="Explain us here..." value={desc} onChange={(e) => setDesc(e.target.value)} />
      </label>
      <button
        type="button"
        className="vm-btn solid wide"
        disabled={submitting}
        onClick={() => {
          if (!reason) {
            setErr('Please select a reason');
            return;
          }
          onSubmit({ reason, desc });
        }}
      >
        {submitting ? 'Submitting...' : 'Submit'} <span className="vr-submit-arrow"><ArrowRightIcon /></span>
      </button>
    </Modal>
  );
}

function DeleteModal({ onClose, onConfirm, deleting = false }) {
  return (
    <div className="vr-overlay" onClick={onClose}>
      <div className="vr-modal vr-delete" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="vr-modal-close vr-delete-close" onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>
        <span className="vr-delete-icon"><TrashIcon /></span>
        <h2 className="vr-delete-title">Are you sure want to Withdraw Bid?</h2>
        <p className="vr-delete-text">Withdrawn bids will be removed from customer view.</p>
        <div className="vr-delete-actions">
          <button type="button" className="vm-btn outline" onClick={onClose}>No</button>
          <button type="button" className="vm-btn solid" disabled={deleting} onClick={onConfirm}>
            {deleting ? 'Withdrawing...' : 'Yes, Withdraw'}
          </button>
        </div>
      </div>
    </div>
  );
}

function BidSuccess({ onGoDashboard, message }) {
  return (
    <div className="vr-success">
      <div className="vr-success-ring">
        <div className="vr-success-circle"><CheckIcon /></div>
      </div>
      <h2>Bid Submitted Successfully</h2>
      <p>{message}</p>
      <button type="button" className="vr-success-btn" onClick={onGoDashboard}>
        Go Back to Dashboard
      </button>
    </div>
  );
}

function PostedBy({ postedBy, showBookmark, saved, onToggle }) {
  const name = postedBy?.name || 'Customer';
  const since = postedBy?.memberSince ? `Member Since ${postedBy.memberSince}` : 'Verified Customer';
  return (
    <section className="vr-section">
      <p className="vr-section-label">POSTED BY</p>
      <div className="vr-row">
        <span className="vr-avatar">{name.charAt(0)}</span>
        <div className="vr-row-text">
          <b>{name}</b>
          <small>{since}</small>
        </div>
        {showBookmark && (
          <button
            type="button"
            className={`vm-bookmark big ${saved ? 'saved' : ''}`}
            onClick={onToggle}
            aria-label="Save"
          >
            <BookmarkIcon filled={saved} />
          </button>
        )}
      </div>
    </section>
  );
}

function ContractDuration({ duration, location }) {
  return (
    <section className="vr-section">
      <p className="vr-section-label">CONTRACT DURATION</p>
      <div className="vr-row">
        <span className="vm-icon-box green"><CalendarIcon /></span>
        <div className="vr-row-text">
          <b>{duration || '12 Months'}</b>
          <small>{location}</small>
        </div>
      </div>
    </section>
  );
}

function Documents({ photos = [], notes }) {
  const openDoc = async (filePath) => {
    try {
      const url = getRequirementFileUrl(filePath);
      const blobUrl = await fetchAuthorizedFileUrl(url);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      alert(err.message || 'Unable to open document');
    }
  };

  return (
    <section className="vr-section">
      <p className="vr-section-label">SITE PHOTOGRAPHS &amp; DOCUMENTS</p>
      {photos.length > 0 ? (
        <div className="vr-docs">
          {photos.slice(0, 4).map((p) => {
            const url = getRequirementFileUrl(p.filePath);
            const isImg = p.mimeType?.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(p.filePath || '');
            return isImg ? (
              <div key={p.id} className="vr-doc" style={{ cursor: 'pointer', overflow: 'hidden' }} onClick={() => openDoc(p.filePath)}>
                <AuthImage src={url} alt={p.originalName || 'Site photo'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            ) : (
              <button key={p.id} type="button" className="vr-doc more" onClick={() => openDoc(p.filePath)}>
                <span className="vr-doc-more-icon"><DocIcon /></span>
                <span className="vr-doc-name">{p.originalName || 'File'}</span>
              </button>
            );
          })}
          {photos.length > 4 && (
            <span className="vr-doc more">
              <span className="vr-doc-more-icon"><DocIcon /></span>
              +{photos.length - 4} More
            </span>
          )}
        </div>
      ) : (
        <p style={{ fontSize: '12px', color: '#6b7280', margin: 0 }}>No site photos attached.</p>
      )}
      <div className="vm-divider" />
      <div className="vr-row top">
        <span className="vm-icon-box green"><DocIcon /></span>
        <div className="vr-row-text">
          <b>Additional notes</b>
          <small className="vr-notes">{notes || 'No additional notes provided.'}</small>
        </div>
      </div>
    </section>
  );
}

function LocationSizeSpec({ detail }) {
  const propLabel = detail.propertyType
    ? `${detail.propertyType.charAt(0).toUpperCase() + detail.propertyType.slice(1)} Property`
    : 'Property';
  const solutionsLabel = (detail.solutionTypes || []).join(', ') || 'Solar Solution';

  return (
    <>
      <section className="vr-section">
        <p className="vr-section-label">LOCATION</p>
        <div className="vr-row">
          <span className="vm-icon-box green"><PinIcon /></span>
          <div className="vr-row-text">
            <b>{[detail.city, detail.state].filter(Boolean).join(', ') || detail.locationText}</b>
            <small>{detail.locationText}{detail.pincode ? ` - ${detail.pincode}` : ''}</small>
          </div>
        </div>
      </section>

      <section className="vr-section">
        <p className="vr-section-label">SYSTEM SIZE</p>
        <div className="vr-row">
          <span className="vm-icon-box green"><GridIcon /></span>
          <div className="vr-row-text">
            <b>{detail.capacityKw ? `${detail.capacityKw} kWp System Capacity` : 'Capacity TBD'}</b>
            <small>{detail.systemType ? detail.systemType.replace('_', '-').toUpperCase() : 'Solar System'}</small>
          </div>
        </div>
      </section>

      <section className="vr-section">
        <p className="vr-section-label">SPECIFICATION</p>
        <div className="vr-row">
          <span className="vm-icon-box green"><GridIcon /></span>
          <div className="vr-row-text">
            <b>{solutionsLabel}</b>
            <small>{detail.includesBattery ? 'Includes Battery Storage (Battery Brand Required)' : 'Standard Solar Requirement'}</small>
          </div>
        </div>
        <div className="vm-divider" />
        <div className="vr-row">
          <span className="vm-icon-box green"><HomeIcon /></span>
          <div className="vr-row-text">
            <b>{propLabel}</b>
            <small>{detail.wantsFinancing ? 'Customer interested in financing' : 'Standard purchase'}</small>
          </div>
        </div>
      </section>
    </>
  );
}

/* ---------- Component ---------- */
export default function VendorReviewOpportunity({ item, startWithBid, onBack, onGoDashboard }) {
  const requirementId = item.requirementId || item.id;
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(Boolean(item.isSaved));
  const [menuOpen, setMenuOpen] = useState(false);
  const [showBid, setShowBid] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyingId, setReplyingId] = useState(null);
  const [reportNotice, setReportNotice] = useState('');

  const [catOptions, setCatOptions] = useState({
    panels: DEFAULT_PANELS,
    inverters: DEFAULT_INVERTERS,
    cables: DEFAULT_CABLES,
    batteries: DEFAULT_BATTERIES,
    warranties: DEFAULT_WARRANTIES,
    installs: DEFAULT_INSTALLS,
    reportReasons: DEFAULT_REPORT_REASONS,
  });

  const menuRef = useRef(null);

  const loadDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getOpportunity(requirementId);
      setDetail(data);
      setSaved(Boolean(data?.isSaved));
      if (startWithBid && data?.canBid) {
        setShowBid(true);
      }
    } catch (err) {
      setError(err.message || 'Failed to load opportunity details');
    } finally {
      setLoading(false);
    }
  }, [requirementId, startWithBid]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    Promise.all([
      getCategories('panel_brand'),
      getCategories('inverter_brand'),
      getCategories('cable_brand'),
      getCategories('battery_brand'),
      getCategories('warranty'),
      getCategories('install_time'),
      getCategories('report_reason'),
    ])
      .then(([p, inv, cab, bat, war, ins, rep]) => {
        setCatOptions({
          panels: p?.length ? p.map((x) => x.label) : DEFAULT_PANELS,
          inverters: inv?.length ? inv.map((x) => x.label) : DEFAULT_INVERTERS,
          cables: cab?.length ? cab.map((x) => x.label) : DEFAULT_CABLES,
          batteries: bat?.length ? bat.map((x) => x.label) : DEFAULT_BATTERIES,
          warranties: war?.length ? war.map((x) => x.label) : DEFAULT_WARRANTIES,
          installs: ins?.length ? ins.map((x) => x.label) : DEFAULT_INSTALLS,
          reportReasons: rep?.length ? rep.map((x) => x.label) : DEFAULT_REPORT_REASONS,
        });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const isAmc = (detail?.type || item.type) === 'om' || item.kind === 'amc';
  const myBid = detail?.myBid || null;
  const isBid = Boolean(myBid);
  const isApproved = myBid?.status === 'verified' || myBid?.status === 'shortlisted';
  const isRejected = myBid?.status === 'rejected';
  const isLost = myBid?.status === 'lost';
  const isWon = myBid?.status === 'won';
  const showFooter = Boolean(detail && !myBid);
  const canEdit = Boolean(detail?.canEditBid);
  const countdownText = formatDeadlineCountdown(detail?.biddingDeadline);

  const buildJobBidFormData = (form, includeReqId = true) => {
    const fd = new FormData();
    if (includeReqId) fd.append('requirementId', String(requirementId));
    fd.append('totalPrice', String(form.price));
    if (form.subsidy) fd.append('subsidyEstimate', String(form.subsidy));
    fd.append('panelBrand', form.panel);
    fd.append('inverterBrand', form.inverter);
    fd.append('cableBrand', form.cable);
    if (form.battery) fd.append('batteryBrand', form.battery);
    if (form.warranty) fd.append('warrantyYears', String(parseInt(form.warranty, 10) || 1));
    if (form.install) {
      const weeks = parseInt(form.install, 10) || 1;
      fd.append('installWeeks', String(weeks));
      fd.append('installTimelineDays', String(weeks * 7));
    }
    fd.append('emiAvailable', String(Boolean(form.emi)));
    fd.append('financingAssist', String(Boolean(form.financingAssist)));
    if (form.notes) fd.append('notes', form.notes);
    for (const f of form.files || []) {
      fd.append('documents', f);
    }
    return fd;
  };

  const handleBidSubmit = async (form) => {
    try {
      setSubmitting(true);
      setModalError('');
      if (isAmc) {
        await createBid({
          requirementId,
          monthlyPrice: form.monthly,
          amcMonths: form.months,
          totalPrice: form.full,
          amcVisits: form.visits,
          amcCoverage: form.coverage,
          amcResponseTime: form.responseTime,
          amcPartsIncluded: form.partsIncluded,
          amcTerms: form.terms,
        });
      } else {
        await createBid(buildJobBidFormData(form, true));
      }
      setShowBid(false);
      setDone(true);
    } catch (err) {
      setModalError(err.message || 'Failed to submit bid');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (form) => {
    if (!myBid) return;
    try {
      setSubmitting(true);
      setModalError('');
      if (isAmc) {
        await updateBid(myBid.id, {
          monthlyPrice: form.monthly,
          amcMonths: form.months,
          totalPrice: form.full,
          amcVisits: form.visits,
          amcCoverage: form.coverage,
          amcResponseTime: form.responseTime,
          amcPartsIncluded: form.partsIncluded,
          amcTerms: form.terms,
        });
      } else {
        await updateBid(myBid.id, buildJobBidFormData(form, false));
      }
      setShowEdit(false);
      await loadDetail();
    } catch (err) {
      setModalError(err.message || 'Failed to update bid');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!myBid) return;
    try {
      setSubmitting(true);
      await withdrawBid(myBid.id);
      setShowDelete(false);
      onBack();
    } catch (err) {
      alert(err.message || 'Failed to withdraw bid');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportSubmit = async (payload) => {
    try {
      setSubmitting(true);
      await reportOpportunity(requirementId, payload);
      setShowReport(false);
      setReportNotice('Project reported. Our team will review it.');
    } catch (err) {
      alert(err.message || 'Failed to submit report');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSave = async () => {
    try {
      if (saved) {
        await unsaveOpportunity(requirementId);
        setSaved(false);
      } else {
        await saveOpportunity(requirementId);
        setSaved(true);
      }
    } catch (err) {
      console.error('Bookmark error:', err);
    }
  };

  const handleReplyInfo = async (infoReqId) => {
    const answer = (replyDrafts[infoReqId] || '').trim();
    if (!answer) return;
    try {
      setReplyingId(infoReqId);
      await replyInfoRequest(infoReqId, answer);
      setReplyDrafts((prev) => ({ ...prev, [infoReqId]: '' }));
      await loadDetail();
    } catch (err) {
      alert(err.message || 'Failed to send reply');
    } finally {
      setReplyingId(null);
    }
  };

  if (done) {
    return (
      <BidSuccess
        onGoDashboard={onGoDashboard}
        message={
          isAmc
            ? 'Your proposal has been submitted successfully. Our admin team will verify your bid shortly.'
            : 'Your bid has been submitted successfully. Our admin team will review your bid and notify the customer once approved.'
        }
      />
    );
  }

  if (loading) {
    return (
      <div className="vr-page" style={{ padding: '28px', textAlign: 'center', color: '#6b7280' }}>
        Loading opportunity details...
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="vr-page" style={{ padding: '24px' }}>
        <button type="button" className="vr-back" onClick={onBack} aria-label="Back"><ArrowLeftIcon /></button>
        <p style={{ color: '#dc2626', marginTop: '12px' }}>{error || 'Opportunity not found'}</p>
      </div>
    );
  }

  const menuItems = isBid
    ? [
        ...(canEdit ? [{ key: 'edit', label: 'Edit Bid', Icon: EditIcon, run: () => { setModalError(''); setShowEdit(true); } }] : []),
        ...(!isWon && !isLost ? [{ key: 'delete', label: 'Withdraw Bid', Icon: TrashIcon, run: () => setShowDelete(true) }] : []),
        { key: 'help', label: 'Report Project', Icon: HelpIcon, run: () => setShowReport(true) },
      ]
    : [{ key: 'report', label: 'Report Project', Icon: ShieldIcon, run: () => setShowReport(true) }];

  const editInitial = myBid
    ? {
        panel: myBid.panelBrand || '',
        inverter: myBid.inverterBrand || '',
        cable: myBid.cableBrand || '',
        battery: myBid.batteryBrand || '',
        warranty: myBid.warrantyYears ? `${myBid.warrantyYears} ${myBid.warrantyYears === 1 ? 'Year' : 'Years'}` : '',
        install: myBid.installWeeks ? `${myBid.installWeeks} ${myBid.installWeeks === 1 ? 'Week' : 'Weeks'}` : '',
        price: myBid.totalPrice ? String(Math.round(myBid.totalPrice)) : '',
        subsidy: myBid.subsidyEstimate ? String(Math.round(myBid.subsidyEstimate)) : '',
        emi: Boolean(myBid.emiAvailable),
        financingAssist: Boolean(myBid.financingAssist),
        notes: myBid.notes || '',
        files: [],
      }
    : null;

  const editAmcInitial = myBid
    ? {
        visits: myBid.amcVisits || '',
        monthly: myBid.monthlyPrice ? String(Math.round(myBid.monthlyPrice)) : '',
        coverage: myBid.amcCoverage || [],
        responseTime: myBid.amcResponseTime || '',
        partsIncluded: Boolean(myBid.amcPartsIncluded),
        terms: myBid.amcTerms || '',
      }
    : null;

  const badgeClass = isLost || isRejected ? 'lost' : isApproved || isWon ? 'approved' : 'pending';
  const badgeText = isWon
    ? 'BID WON'
    : isLost
      ? 'BID LOST'
      : isRejected
        ? 'REJECTED'
        : isApproved
          ? 'LIVE / VERIFIED'
          : 'APPROVAL PENDING';

  return (
    <>
      <div className="vr-page">
        {/* Header */}
        <div className="vr-header">
          <button type="button" className="vr-back" onClick={onBack} aria-label="Back"><ArrowLeftIcon /></button>
          <div className="vr-header-text">
            <h2 className="vr-title">{detail.title || (isAmc ? 'Review AMC Opportunity' : 'Review Opportunity')}</h2>
            <p className="vr-sub">
              {[detail.requirementCode, detail.city, detail.state, countdownText].filter(Boolean).join(' • ')}
            </p>
          </div>

          {!isLost && (
            <div className="vr-menu-wrap" ref={menuRef}>
              <button type="button" className="vr-dots" onClick={() => setMenuOpen((o) => !o)} aria-label="More">
                <DotsIcon />
              </button>
              {menuOpen && (
                <div className="vr-menu">
                  {menuItems.map(({ key, label, Icon, run }) => (
                    <button key={key} type="button" onClick={() => { setMenuOpen(false); run(); }}>
                      <span className="vr-menu-icon"><Icon /></span>
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="vr-body">
          {reportNotice && (
            <div style={{ padding: '10px 12px', background: '#ecfdf5', color: '#065f46', borderRadius: '8px', fontSize: '12px' }}>
              {reportNotice}
            </div>
          )}

          {isBid && isRejected && myBid.rejectReason && (
            <div style={{ padding: '10px 12px', background: '#fef2f2', color: '#991b1b', borderRadius: '8px', fontSize: '12px' }}>
              <strong>Admin Rejection Reason:</strong> {myBid.rejectReason}
              {canEdit && ' — You can edit and resubmit your bid from the menu above.'}
            </div>
          )}

          {isBid && isAmc && (
            <>
              <section className="vr-section">
                <div className="vr-bid-top">
                  <p className="vr-section-label">BIDDING DETAILS</p>
                  <span className={`vr-badge ${badgeClass}`}>{badgeText}</span>
                </div>

                <div className="vr-bid-price-row">
                  <h3 className="vr-bid-price">{formatInrShort(myBid.monthlyPrice)}/mo</h3>
                  <span className="vr-level"><TrophyIcon />BID SUBMITTED</span>
                </div>

                <div className="vr-chips">
                  <span className="vr-chip">Full Payment ({myBid.amcMonths || 12} mo): <b>{formatInrShort(myBid.totalPrice)}</b></span>
                  <span className="vr-chip">Visits/Year: <b>{myBid.amcVisits}</b></span>
                  {myBid.amcCoverage?.length > 0 && (
                    <span className="vr-chip">Coverage: <b>{myBid.amcCoverage.join(', ')}</b></span>
                  )}
                  {myBid.amcResponseTime && (
                    <span className="vr-chip">Response: <b>{myBid.amcResponseTime}</b></span>
                  )}
                  {myBid.amcPartsIncluded !== null && myBid.amcPartsIncluded !== undefined && (
                    <span className="vr-chip">Parts: <b>{myBid.amcPartsIncluded ? 'Included' : 'Excluded'}</b></span>
                  )}
                </div>
                {myBid.amcTerms && (
                  <p style={{ fontSize: '12px', color: '#4b5563', marginTop: '8px' }}>
                    <strong>Terms:</strong> {myBid.amcTerms}
                  </p>
                )}
              </section>
            </>
          )}

          {isBid && !isAmc && (
            <>
              <section className="vr-section">
                <div className="vr-bid-top">
                  <p className="vr-section-label">BIDDING DETAILS</p>
                  <span className={`vr-badge ${badgeClass}`}>{badgeText}</span>
                </div>

                <div className="vr-bid-price-row">
                  <h3 className="vr-bid-price">{formatInrShort(myBid.totalPrice)}</h3>
                  <span className="vr-level"><TrophyIcon />{myBid.status === 'shortlisted' ? 'SHORTLISTED' : 'SUBMITTED'}</span>
                </div>

                {myBid.subsidyEstimate > 0 && (
                  <p className="vr-subsidy">~{formatInrShort(myBid.subsidyEstimate)} subsidy est.</p>
                )}

                <div className="vr-chips">
                  {myBid.panelBrand && <span className="vr-chip">Panel: <b>{myBid.panelBrand}</b></span>}
                  {myBid.inverterBrand && <span className="vr-chip">Inverter: <b>{myBid.inverterBrand}</b></span>}
                  {myBid.cableBrand && <span className="vr-chip">Cable: <b>{myBid.cableBrand}</b></span>}
                  {myBid.batteryBrand && <span className="vr-chip">Battery: <b>{myBid.batteryBrand}</b></span>}
                </div>

                {myBid.emiAvailable && (
                  <span className="vr-emi"><i />EMI Payment Available</span>
                )}
              </section>

              <section className="vr-section">
                <p className="vr-section-label">MORE BIDDING DETAILS</p>
                <div className="vr-more-bid">
                  <span><i className="vr-more-icon"><ShieldCheckIcon /></i>{myBid.warrantyYears ? `${myBid.warrantyYears}yr warranty` : 'Standard warranty'}</span>
                  <span><i className="vr-more-icon"><ClockIcon /></i>{myBid.installWeeks ? `${myBid.installWeeks} week install` : 'TBD'}</span>
                </div>
                {myBid.documents?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
                    {myBid.documents.map((doc) => (
                      <button
                        key={doc.id}
                        type="button"
                        className="vr-chip"
                        style={{ cursor: 'pointer', border: '1px solid #d1d5db' }}
                        onClick={async () => {
                          try {
                            const blobUrl = await fetchAuthorizedFileUrl(getBidFileUrl(doc.filePath));
                            window.open(blobUrl, '_blank', 'noopener,noreferrer');
                          } catch (err) {
                            alert(err.message || 'Unable to open file');
                          }
                        }}
                      >
                        📄 {doc.originalName || 'Document'}
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {/* Customer Info Requests on Vendor's Bid */}
          {isBid && myBid.infoRequests?.length > 0 && (
            <section className="vr-section">
              <p className="vr-section-label">CUSTOMER QUESTIONS</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {myBid.infoRequests.map((ir) => (
                  <div key={ir.id} style={{ padding: '10px 12px', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#111827' }}>Q: {ir.question}</div>
                    {ir.answer ? (
                      <div style={{ fontSize: '13px', color: '#047857', marginTop: '6px' }}>A: {ir.answer}</div>
                    ) : (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                        <input
                          type="text"
                          className="vr-input"
                          style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '6px 10px', flex: 1 }}
                          placeholder="Type your reply..."
                          value={replyDrafts[ir.id] || ''}
                          onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [ir.id]: e.target.value }))}
                        />
                        <button
                          type="button"
                          className="vm-btn solid"
                          style={{ padding: '6px 14px', width: 'auto' }}
                          disabled={replyingId === ir.id}
                          onClick={() => handleReplyInfo(ir.id)}
                        >
                          {replyingId === ir.id ? '...' : 'Reply'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          <PostedBy postedBy={detail.postedBy} showBookmark={!isBid} saved={saved} onToggle={handleToggleSave} />
          {isAmc && <ContractDuration duration={detail.duration} location={[detail.city, detail.state].filter(Boolean).join(', ')} />}
          <LocationSizeSpec detail={detail} />
          <Documents photos={detail.photos} notes={detail.notes} />
        </div>

        {/* Footer: only when no active bid yet */}
        {showFooter && (
          <div className="vr-footer">
            {canEdit || detail.canBid ? (
              <button
                type="button"
                className="vm-btn solid"
                onClick={() => { setModalError(''); setShowBid(true); }}
              >
                Submit Bid
              </button>
            ) : (
              <button type="button" className="vm-btn outline" disabled>
                Bidding Closed
              </button>
            )}
          </div>
        )}
      </div>

      {showBid && (isAmc
        ? <AmcBidModal detail={detail} onClose={() => setShowBid(false)} onSubmit={handleBidSubmit} submitting={submitting} serverError={modalError} />
        : <SubmitBidModal detail={detail} options={catOptions} onClose={() => setShowBid(false)} onSubmit={handleBidSubmit} submitting={submitting} serverError={modalError} />)}

      {showEdit && (isAmc
        ? <AmcBidModal detail={detail} title="Edit AMC Bid" initial={editAmcInitial} onClose={() => setShowEdit(false)} onSubmit={handleEditSubmit} submitting={submitting} serverError={modalError} />
        : <SubmitBidModal detail={detail} options={catOptions} title="Edit Bid" initial={editInitial} onClose={() => setShowEdit(false)} onSubmit={handleEditSubmit} submitting={submitting} serverError={modalError} />)}

      {showDelete && <DeleteModal onClose={() => setShowDelete(false)} onConfirm={handleDelete} deleting={submitting} />}
      {showReport && <ReportModal detail={detail} reasons={catOptions.reportReasons} onClose={() => setShowReport(false)} onSubmit={handleReportSubmit} submitting={submitting} />}
    </>
  );
}
