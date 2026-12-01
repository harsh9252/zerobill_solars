import React, { useState, useRef, useEffect } from 'react';
import CustomDropdown from '../../components/CustomDropdown';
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

/* ---------- Data (API se aayega) ---------- */
const details = {
  postedBy: { name: 'A*****h', since: 'Member Since 2018' },
  location: { title: 'Cape Town, Western Cape', sub: 'Atlantic Seaboard Region' },
  size: { title: '3 kWp System Capacity', sub: 'Suitable for medium-sized homes' },
  specs: [
    { Icon: GridIcon, title: 'Solar Panels', sub: 'Generate clean electricity from sunlight' },
    { Icon: HomeIcon, title: 'Residential Property', sub: 'Single family household setup' },
  ],
  // yahan apni images ka import/path daalo
  documents: ['', '', ''],
  moreDocs: 4,
  notes: 'Ut vel tincidunt lorem. Duis urna lacus, pharetra sed interdum nec, volutpat condimentum felis. Ut justo ipsum, sodales a dictum id, faucibus nec quam.',
};

/* Vendor ki apni job bid */
const myBid = {
  price: '₹2.72 L',
  subsidy: '~₹78k subsidy est.',
  panel: 'Adani 545W',
  inverter: 'Growaat',
  cable: 'Polycab',
  emi: true,
  warranty: '25yr warranty',
  install: '3 week install',
  level: 'LEVEL 1',
};

/* Vendor ki apni AMC bid */
const myAmcBid = {
  price: '₹2,000/mo',
  subsidy: '~₹78k subsidy est.',
  fullPayment: '₹24,000',
  months: 12,
  visits: '7',
  coverage: ['AC', 'Deep Cleaning', 'Filters'],
  emi: true,
  level: 'LEVEL 1',
};

const panelTypes = ['Adani 545W', 'Waaree 540W', 'Tata 450W'];
const inverterTypes = ['Growaat', 'Havells', 'Luminous'];
const cableTypes = ['Polycab', 'Havells', 'KEI'];
const warrantyOptions = ['1 Year', '2 Years', '5 Years', '10 Years', '25 Years'];
const installOptions = ['1 Week', '2 Weeks', '3 Weeks', '4 Weeks', '6 Weeks'];
const reportReasons = ['Fake / spam project', 'Incorrect details', 'Inappropriate content', 'Other'];

/* ---------- Small pieces ---------- */
function Modal({ title, subtitle, onClose, children, wide }) {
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
        {children}
      </div>
    </div>
  );
}

function Select({ label, placeholder, options, value, onChange }) {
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
    </div>
  );
}

function SubmitBidModal({ item, onClose, onSubmit, initial, title = 'Submit Bid' }) {
  const [form, setForm] = useState(
    initial || {
      panel: '', inverter: '', cable: '', warranty: '', install: '',
      price: '', subsidy: '', emi: false, file: null,
    }
  );
  const fileRef = useRef(null);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Modal title={title} subtitle={`${item.title} • Chandigarh`} onClose={onClose} wide>
      <div className="vr-grid-3">
        <Select label="Panel Type" placeholder="e.g. Adani 545W" options={panelTypes} value={form.panel} onChange={set('panel')} />
        <Select label="Inverter Type" placeholder="e.g. Growaat" options={inverterTypes} value={form.inverter} onChange={set('inverter')} />
        <Select label="Cable Type" placeholder="e.g. Polycab" options={cableTypes} value={form.cable} onChange={set('cable')} />
      </div>

      <div className="vr-grid-2">
        <Select label="Total Warranty" placeholder="In Years" options={warrantyOptions} value={form.warranty} onChange={set('warranty')} />
        <Select label="Total Installation est." placeholder="In Weeks" options={installOptions} value={form.install} onChange={set('install')} />
      </div>

      <div className="vr-field">
        <span className="vr-label">Upload Documents</span>
        <button type="button" className="vr-upload" onClick={() => fileRef.current && fileRef.current.click()}>
          <span className="vr-upload-icon"><UploadIcon /></span>
          <span>
            <b>{form.file ? form.file.name : 'Tap to upload'}</b>
            <small>Supports PDF, JPG, PNG up to 10MB</small>
          </span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          hidden
          onChange={(e) => set('file')(e.target.files[0] || null)}
        />
      </div>

      <div className="vr-grid-2">
        <label className="vr-field">
          <span className="vr-label">Project Price</span>
          <span className="vr-input-wrap">
            <span className="vr-rupee">₹</span>
            <input className="vr-input" inputMode="numeric" placeholder="Enter Bidding Price"
              value={form.price} onChange={(e) => set('price')(e.target.value.replace(/\D/g, ''))} />
          </span>
        </label>
        <label className="vr-field">
          <span className="vr-label">Estimated Subsidy Amount</span>
          <span className="vr-input-wrap">
            <span className="vr-rupee">₹</span>
            <input className="vr-input" inputMode="numeric" placeholder="Enter Subsidy Price"
              value={form.subsidy} onChange={(e) => set('subsidy')(e.target.value.replace(/\D/g, ''))} />
          </span>
        </label>
      </div>

      <label className="vr-check">
        <input type="checkbox" checked={form.emi} onChange={(e) => set('emi')(e.target.checked)} />
        <span className="vr-check-box" />
        EMI Payment Available
      </label>

      <button type="button" className="vm-btn solid wide" onClick={() => onSubmit(form)}>
        {title}
      </button>
    </Modal>
  );
}

/* AMC bid popup (submit + edit) */
function AmcBidModal({ item, onClose, onSubmit, initial, title = 'Submit AMC Bid' }) {
  const duration = item.duration || '12 Months';
  const months = parseInt(duration, 10) || 12;

  const [visits, setVisits] = useState(initial ? initial.visits : '');
  const [monthly, setMonthly] = useState(initial ? initial.monthly : '');
  const [coverageText, setCoverageText] = useState('');
  const [tags, setTags] = useState(initial ? initial.coverage : []);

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

  return (
    <Modal title={title} subtitle="Rooftop Solar 5kWp • Chandigarh" onClose={onClose}>
      <label className="vr-field">
        <span className="vr-label">Contract Duration</span>
        <span className="vr-input-wrap disabled">
          <input className="vr-input" value={duration} readOnly />
        </span>
      </label>

      <label className="vr-field">
        <span className="vr-label">Total Visit</span>
        <span className="vr-input-wrap">
          <input className="vr-input" placeholder="eg: 6 Visit" value={visits}
            onChange={(e) => setVisits(e.target.value)} />
        </span>
      </label>

      <div className="vr-grid-2">
        <label className="vr-field">
          <span className="vr-label">Monthly Payment</span>
          <span className="vr-input-wrap">
            <span className="vr-rupee">₹</span>
            <input className="vr-input" inputMode="numeric" placeholder="eg: 2,000"
              value={monthly} onChange={(e) => setMonthly(e.target.value.replace(/\D/g, ''))} />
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
        <span className="vr-label">Coverage</span>
        <span className="vr-input-wrap">
          <input className="vr-input" placeholder="eg: Cleaning, Grass cutting (Enter dabao)"
            value={coverageText} onChange={(e) => setCoverageText(e.target.value)}
            onKeyDown={onKeyDown} onBlur={addTag} />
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

      <button type="button" className="vm-btn solid wide"
        onClick={() => onSubmit({ duration, visits, monthly, full, coverage: tags })}>
        {title === 'Submit AMC Bid' ? 'Submit Bid' : 'Update Bid'}
      </button>
    </Modal>
  );
}

function ReportModal({ onClose, onSubmit }) {
  const [reason, setReason] = useState('');
  const [desc, setDesc] = useState('');

  return (
    <Modal title="Report Project" subtitle="Rooftop Solar 5kWp" onClose={onClose}>
      <Select label="Report Reason" placeholder="Select" options={reportReasons} value={reason} onChange={setReason} />
      <label className="vr-field">
        <span className="vr-label">Description</span>
        <textarea className="vr-textarea" placeholder="Explain us here..." value={desc} onChange={(e) => setDesc(e.target.value)} />
      </label>
      <button type="button" className="vm-btn solid wide" onClick={() => onSubmit({ reason, desc })}>
        Submit <span className="vr-submit-arrow"><ArrowRightIcon /></span>
      </button>
    </Modal>
  );
}

/* Delete confirm: trash icon + No / Yes, Delete */
function DeleteModal({ onClose, onConfirm }) {
  return (
    <div className="vr-overlay" onClick={onClose}>
      <div className="vr-modal vr-delete" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="vr-modal-close vr-delete-close" onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>
        <span className="vr-delete-icon"><TrashIcon /></span>
        <h2 className="vr-delete-title">Are you sure want to Delete Bid?</h2>
        <p className="vr-delete-text">Deleted bids can't be restore. Take Your Decision Wisely.</p>
        <div className="vr-delete-actions">
          <button type="button" className="vm-btn outline" onClick={onClose}>No</button>
          <button type="button" className="vm-btn solid" onClick={onConfirm}>Yes, Delete</button>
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

function PostedBy({ showBookmark, saved, onToggle }) {
  return (
    <section className="vr-section">
      <p className="vr-section-label">POSTED BY</p>
      <div className="vr-row">
        <span className="vr-avatar">{details.postedBy.name.charAt(0)}</span>
        <div className="vr-row-text">
          <b>{details.postedBy.name}</b>
          <small>{details.postedBy.since}</small>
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

function ContractDuration({ duration }) {
  return (
    <section className="vr-section">
      <p className="vr-section-label">CONTRACT DURATION</p>
      <div className="vr-row">
        <span className="vm-icon-box green"><CalendarIcon /></span>
        <div className="vr-row-text">
          <b>{duration || '12 Months'}</b>
          <small>{details.location.sub}</small>
        </div>
      </div>
    </section>
  );
}

function Documents() {
  return (
    <section className="vr-section">
      <p className="vr-section-label">DOCUMENTS</p>
      <div className="vr-docs">
        {details.documents.map((src, i) => (
          src
            ? <img key={i} className="vr-doc" src={src} alt={`Document ${i + 1}`} />
            : <span key={i} className="vr-doc placeholder" />
        ))}
        <span className="vr-doc more">
          <span className="vr-doc-more-icon"><DocIcon /></span>
          +{details.moreDocs} More
        </span>
      </div>
      <div className="vm-divider" />
      <div className="vr-row top">
        <span className="vm-icon-box green"><DocIcon /></span>
        <div className="vr-row-text">
          <b>Additional notes</b>
          <small className="vr-notes">{details.notes}</small>
        </div>
      </div>
    </section>
  );
}

function LocationSizeSpec() {
  return (
    <>
      <section className="vr-section">
        <p className="vr-section-label">LOCATION</p>
        <div className="vr-row">
          <span className="vm-icon-box green"><PinIcon /></span>
          <div className="vr-row-text"><b>{details.location.title}</b><small>{details.location.sub}</small></div>
        </div>
      </section>

      <section className="vr-section">
        <p className="vr-section-label">SYSTEM SIZE</p>
        <div className="vr-row">
          <span className="vm-icon-box green"><GridIcon /></span>
          <div className="vr-row-text"><b>{details.size.title}</b><small>{details.size.sub}</small></div>
        </div>
      </section>

      <section className="vr-section">
        <p className="vr-section-label">SPECIFICATION</p>
        {details.specs.map(({ Icon, title, sub }, i) => (
          <React.Fragment key={title}>
            {i > 0 && <div className="vm-divider" />}
            <div className="vr-row">
              <span className="vm-icon-box green"><Icon /></span>
              <div className="vr-row-text"><b>{title}</b><small>{sub}</small></div>
            </div>
          </React.Fragment>
        ))}
      </section>
    </>
  );
}

/* ---------- Component ---------- */
export default function VendorReviewOpportunity({ item, startWithBid, onBack, onGoDashboard }) {
  const isAmc = item.kind === 'amc';
  const isBid = ['pending', 'approved', 'lost'].includes(item.status);
  const isApproved = item.status === 'approved';
  const isLost = item.status === 'lost';
  const showFooter = item.status === 'new';

  const [saved, setSaved] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showBid, setShowBid] = useState(showFooter && !!startWithBid);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [done, setDone] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const handleBidSubmit = (form) => {
    // TODO: API call (item.id, form)
    setShowBid(false);
    setDone(true);
  };
  const handleEditSubmit = (form) => {
    // TODO: API call update bid (item.id, form)
    setShowEdit(false);
  };
  const handleDelete = () => {
    // TODO: API call delete bid (item.id)
    setShowDelete(false);
    onBack();
  };
  const handleReportSubmit = (payload) => {
    // TODO: API call (item.id, payload)
    setShowReport(false);
  };
  const handleAskQuestion = () => { /* TODO: chat kholein */ };
  const handleNeedHelp = () => { /* TODO: help / support kholein */ };

  if (done) {
    return (
      <BidSuccess
        onGoDashboard={onGoDashboard}
        message={
          isAmc
            ? 'Your proposal has been submitted successfully. The customer will review your bid and contact you with the next steps.'
            : 'Your bid has been submitted successfully. Our admin team will review your bid and get back to you once the review is completed.'
        }
      />
    );
  }

  /* 3-dot menu items, status ke hisaab se */
  const menuItems = isBid
    ? [
        ...(!isApproved ? [{ key: 'edit', label: 'Edit Bid', Icon: EditIcon, run: () => setShowEdit(true) }] : []),
        { key: 'delete', label: 'Delete Bid', Icon: TrashIcon, run: () => setShowDelete(true) },
        { key: 'help', label: 'Need Help', Icon: HelpIcon, run: handleNeedHelp },
      ]
    : [{ key: 'report', label: 'Report Project', Icon: ShieldIcon, run: () => setShowReport(true) }];

  const editInitial = {
    panel: myBid.panel, inverter: myBid.inverter, cable: myBid.cable,
    warranty: '25 Years', install: '3 Weeks',
    price: '272000', subsidy: '78000', emi: myBid.emi, file: null,
  };

  const editAmcInitial = {
    visits: myAmcBid.visits,
    monthly: '2000',
    coverage: myAmcBid.coverage,
  };

  const badgeClass = isLost ? 'lost' : isApproved ? 'approved' : 'pending';
  const badgeText = isLost ? 'BID LOST' : isApproved ? 'APPROVED' : 'APPROVAL PENDING';

  return (
    <>
      <div className="vr-page">
        {/* Header */}
        <div className="vr-header">
          <button type="button" className="vr-back" onClick={onBack} aria-label="Back"><ArrowLeftIcon /></button>
          <div className="vr-header-text">
            <h2 className="vr-title">{isAmc ? 'Review AMC Opportunity' : 'Review Opportunity'}</h2>
            <p className="vr-sub">Rooftop Solar • Chandigarh</p>
          </div>

          {/* 3-dot menu: lost par nahi dikhega */}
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
          {isBid && isAmc && (
            <>
              {/* AMC bidding details */}
              <section className="vr-section">
                <div className="vr-bid-top">
                  <p className="vr-section-label">BIDDING DETAILS</p>
                  <span className={`vr-badge ${badgeClass}`}>{badgeText}</span>
                </div>

                <div className="vr-bid-price-row">
                  <h3 className="vr-bid-price">{myAmcBid.price}</h3>
                  <span className="vr-level"><TrophyIcon />{myAmcBid.level}</span>
                </div>

                <p className="vr-subsidy">{myAmcBid.subsidy}</p>

                <div className="vr-chips">
                  <span className="vr-chip">Full Payment ({myAmcBid.months} mo): <b>{myAmcBid.fullPayment}</b></span>
                  <span className="vr-chip">Total Visit Per Year <b>{myAmcBid.visits}</b></span>
                  <span className="vr-chip">Coverage: <b>{myAmcBid.coverage.join(', ')}</b></span>
                </div>

                {myAmcBid.emi && (
                  <span className="vr-emi"><i />EMI Payment Available</span>
                )}
              </section>

              <PostedBy showBookmark={false} />
              <ContractDuration duration={item.duration} />
              <Documents />

              <h3 className="vr-more-info">MORE INFORMATION</h3>
              <LocationSizeSpec />
            </>
          )}

          {isBid && !isAmc && (
            <>
              {/* Job bidding details */}
              <section className="vr-section">
                <div className="vr-bid-top">
                  <p className="vr-section-label">BIDDING DETAILS</p>
                  <span className={`vr-badge ${badgeClass}`}>{badgeText}</span>
                </div>

                <div className="vr-bid-price-row">
                  <h3 className="vr-bid-price">{myBid.price}</h3>
                  <span className="vr-level"><TrophyIcon />{myBid.level}</span>
                </div>

                <p className="vr-subsidy">{myBid.subsidy}</p>

                <div className="vr-chips">
                  <span className="vr-chip">Panel: <b>{myBid.panel}</b></span>
                  <span className="vr-chip">Inverter: <b>{myBid.inverter}</b></span>
                  <span className="vr-chip">Cable: <b>{myBid.cable}</b></span>
                </div>

                {myBid.emi && (
                  <span className="vr-emi"><i />EMI Payment Available</span>
                )}
              </section>

              <section className="vr-section">
                <p className="vr-section-label">MORE BIDDING DETAILS</p>
                <div className="vr-more-bid">
                  <span><i className="vr-more-icon"><ShieldCheckIcon /></i>{myBid.warranty}</span>
                  <span><i className="vr-more-icon"><ClockIcon /></i>{myBid.install}</span>
                </div>
              </section>

              <PostedBy showBookmark={false} />
              <Documents />

              <h3 className="vr-more-info">MORE INFORMATION</h3>
              <LocationSizeSpec />
            </>
          )}

          {!isBid && isAmc && (
            <>
              <PostedBy showBookmark saved={saved} onToggle={() => setSaved((s) => !s)} />
              <ContractDuration duration={item.duration} />
              <Documents />

              <h3 className="vr-more-info">MORE INFORMATION</h3>
              <LocationSizeSpec />
            </>
          )}

          {!isBid && !isAmc && (
            <>
              <PostedBy showBookmark saved={saved} onToggle={() => setSaved((s) => !s)} />
              <LocationSizeSpec />
              <Documents />
            </>
          )}
        </div>

        {/* Footer: sirf new opportunity par */}
        {showFooter && (
          isAmc ? (
            <div className="vr-footer">
              <button type="button" className="vm-btn solid" onClick={() => setShowBid(true)}>Submit Bid</button>
            </div>
          ) : (
            <div className="vr-footer">
              <button type="button" className="vm-btn outline" onClick={handleAskQuestion}>Ask a question</button>
              <button type="button" className="vm-btn solid" onClick={() => setShowBid(true)}>Submit Bid</button>
            </div>
          )
        )}
      </div>

      {showBid && (isAmc
        ? <AmcBidModal item={item} onClose={() => setShowBid(false)} onSubmit={handleBidSubmit} />
        : <SubmitBidModal item={item} onClose={() => setShowBid(false)} onSubmit={handleBidSubmit} />)}

      {showEdit && (isAmc
        ? <AmcBidModal item={item} title="Edit AMC Bid" initial={editAmcInitial}
            onClose={() => setShowEdit(false)} onSubmit={handleEditSubmit} />
        : <SubmitBidModal item={item} title="Edit Bid" initial={editInitial}
            onClose={() => setShowEdit(false)} onSubmit={handleEditSubmit} />)}

      {showDelete && <DeleteModal onClose={() => setShowDelete(false)} onConfirm={handleDelete} />}
      {showReport && <ReportModal onClose={() => setShowReport(false)} onSubmit={handleReportSubmit} />}
    </>
  );
}