import React, { useState, useRef, useEffect } from 'react';
import '../styles/AnnualMaintenance.css';
import '../styles/DefectLiability.css'; // header, tabs, modal, success reuse
import '../styles/Disputes.css'; 
import '../styles/Responsive.css';       // details cards reuse
import '../styles/CustomerTheme.css';       // details cards reuse
import CustomDropdown from '../../components/CustomDropdown';

const defaultVisits = [
  { label: 'Visit 1', date: 'July 01, 2025' },
  { label: 'Visit 2', date: 'July 20, 2025' },
  { label: 'Visit 3', date: 'Aug 09, 2025' },
];

const base = {
  title: 'Solar Array - 10 kW',
  plan: 'Premium Plan',
  validity: 'June 1, 2025 - May 31, 2026',
  nextVisit: 'July 12, 2025',
  total: 6,
  siteName: 'Green Villa Rooftop',
  dspId: 'DSP- 09397',
  refId: 'ZBE-99201',
  contractId: 'AMC - 2025 - 0042',
  vendor: 'GreenTech Solution',
  totalVisits: '6 Visits / Year',
  coverage: 'AC, DEEP CLEANING, FILTER',
  cost: '₹18,000/ Year',
  planNextVisit: 'Sep 15, 2025',
};

// API se aayega
const contracts = [
  { ...base, id: 1, status: 'active', consumed: 3, visits: defaultVisits },
  { ...base, id: 2, status: 'active', consumed: 1, contractId: 'AMC - 2025 - 0043', visits: defaultVisits.slice(0, 1) },
  { ...base, id: 4, status: 'expired', consumed: 6, contractId: 'AMC - 2024 - 0011', visits: defaultVisits },
];

// Pending tab: posted AMC requests jin par bids aa rahi hain (API se aayega)
const sampleBidders = [{ name: 'Amit', avatar: '' }, { name: 'Neha', avatar: '' }];
const postedRequests = [
  { id: 101, type: 'battery', title: 'Solar Roof -5kW', specs: '5 kW • Residential • Chandigarh', siteName: 'Rooftop Solar', refId: 'ZBE-99201', bids: 4, price: '₹18,000', bidders: sampleBidders },
  { id: 102, type: 'panel', title: 'Solar Wind Turbine -10kW', specs: '10 kW • Commercial • Pune', siteName: 'Wind Turbine Site', refId: 'ZBE-99202', bids: 5, price: '₹32,000', bidders: sampleBidders },
  { id: 103, type: 'panel', title: 'Solar Power Station -50kW', specs: '50 kW • Industrial • Kolkata', siteName: 'Power Station', refId: 'ZBE-99203', bids: 2, price: '₹25,000', bidders: sampleBidders },
  { id: 104, type: 'panel', title: 'Solar Wind Turbine -10kW', specs: '10 kW • Commercial • Pune', siteName: 'Wind Turbine Site', refId: 'ZBE-99204', bids: 5, price: '₹32,000', bidders: sampleBidders },
];

// Har request par aayi bids (API se aayega)
const sampleBids = [
  { id: 1, initials: 'SG', vendor: 'SunGrid Power', rating: 4.8, reviews: 126, exp: 8, monthly: 2000, visits: 7, coverage: 'AC, Deep Cleaning, Filters', postedAt: '2026-11-22' },
  { id: 2, initials: 'GT', vendor: 'GreenTech Solution', rating: 4.6, reviews: 98, exp: 6, monthly: 1800, visits: 6, coverage: 'AC, Deep Cleaning, Filters', postedAt: '2026-11-21' },
  { id: 3, initials: 'SP', vendor: 'SunPeak Energy', rating: 4.4, reviews: 64, exp: 5, monthly: 2200, visits: 8, coverage: 'Panel Cleaning, Inverter Check', postedAt: '2026-11-20' },
  { id: 4, initials: 'HS', vendor: 'Helios Services', rating: 4.9, reviews: 210, exp: 10, monthly: 2500, visits: 12, coverage: 'Full Maintenance', postedAt: '2026-11-19' },
  { id: 5, initials: 'BG', vendor: 'BrightGrid Solar', rating: 4.2, reviews: 41, exp: 3, monthly: 1600, visits: 4, coverage: 'Panel Cleaning', postedAt: '2026-11-18' },
];

const sortOptions = [
  { key: 'newest', label: 'Newest Bids' },
  { key: 'lowest', label: 'Lowest Price' },
  { key: 'rating', label: 'Top Rated' },
];

const fmt = (n) => `₹${n.toLocaleString('en-IN')}`;

// Post Contract step 1: user ke projects (API se aayega)
const projects = [
  { id: 1, title: 'Solar Panel Array - 50 kW', specs: '20 kW • Residential • California' },
  { id: 2, title: 'Solar Panel Array - 50 kW', specs: '20 kW • Residential • California' },
  { id: 3, title: 'Solar Panel Array - 50 kW', specs: '20 kW • Residential • California' },
  { id: 4, title: 'Solar Panel Array - 50 kW', specs: '20 kW • Residential • California' },
];

const durations = [
  { value: '6 Months', label: '6 Months' },
  { value: '1 Year', label: '1 Year' },
  { value: '2 Years', label: '2 Years' },
  { value: '3 Years', label: '3 Years' },
];

const tabs = [
  { key: 'active', label: 'Active' },
  { key: 'pending', label: 'Pending' },
  { key: 'expired', label: 'Expired' },
];

const visitReasons = [
  { value: 'Routine Maintenance', label: 'Routine Maintenance' },
  { value: 'Panel Cleaning', label: 'Panel Cleaning' },
  { value: 'Inverter Check', label: 'Inverter Check' },
  { value: 'Performance Issue', label: 'Performance Issue' },
  { value: 'Other', label: 'Other' },
];

const renewOptions = [
  {
    value: 'same',
    title: 'Continue with Same Vendor',
    desc: (vendor) => `Renew your contract with ${vendor} under the same or updated terms.`,
  },
  {
    value: 'change',
    title: 'Change Vendor',
    desc: () => 'Browse and select from other verified vendors for your next contract period.',
  },
];

/* ---------- Icons ---------- */
const BackIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

const SunIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const MoreIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <circle cx="5" cy="12" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="19" cy="12" r="1.8" />
  </svg>
);

const HelpIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.2" />
    <path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="12" cy="17" r="1.2" fill="currentColor" />
  </svg>
);

const DocIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7 3h7l4 4v14H7V3z" stroke="white" strokeWidth="2" strokeLinejoin="round" />
    <path d="M10 12h5M10 16h5" stroke="white" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7 7l10 10M17 7L7 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

const UploadIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ArrowRightIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const BigCheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 13l4 4L19 7" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const BatteryBoltIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="7" width="16" height="10" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
    <path d="M21.5 10.5v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M11.5 9l-2 3h3l-2 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SolarPanelIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 20l2.2-8h12l-2.2 8H6z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M7.4 16h12M14 12l-1.1 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M5 4.5l1.5 1.5M9.5 3v2M4 9h2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const VerifiedIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
    <path d="M8 12.5l3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const StarIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9L12 2.5z" />
  </svg>
);

const ArrowDownIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 5v14M6 13l6 6 6-6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ---------- Bidders (avatars + count) ---------- */
function Bidders({ bidders, total }) {
  const extra = Math.max(total - 2, 0);
  return (
    <div className="amc-bidders">
      <div className="amc-avatars">
        {bidders.slice(0, 2).map((b) =>
          b.avatar ? (
            <img key={b.name} className="amc-avatar" src={b.avatar} alt={b.name} />
          ) : (
            <span key={b.name} className="amc-avatar">{b.name.charAt(0)}</span>
          )
        )}
        <span className="amc-avatar count">{extra > 0 ? `+${extra}` : '0'}</span>
      </div>
      <span>{total} bids received</span>
    </div>
  );
}

/* ---------- Progress ---------- */
function Progress({ consumed, total }) {
  const percent = total ? Math.round((consumed / total) * 100) : 0;
  return (
    <div className="amc-progress-row">
      <div className="amc-progress-track">
        <div className="amc-progress-fill" style={{ width: `${percent}%` }} />
      </div>
      <span className="amc-progress-label">
        Visit Consumed <b>{consumed}/{total}</b>
      </span>
    </div>
  );
}

/* ---------- Contract Details ---------- */
function ContractDetails({ contract, onBack }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const isActive = contract.status === 'active';
  const isExpired = contract.status === 'expired';

  // Schedule visit flow
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const fileInputRef = useRef(null);

  // Renew flow (sirf expired contract mein)
  const [renewOpen, setRenewOpen] = useState(false);
  const [renewChoice, setRenewChoice] = useState('same');

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNeedHelp = () => {
    setMenuOpen(false);
    // TODO: Help & Support page kholein
  };

  const resetForm = () => {
    setReason('');
    setDescription('');
    setFiles([]);
  };

  const closeSchedule = () => {
    setScheduleOpen(false);
    resetForm();
  };

  const handleFiles = (e) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    setFiles(Array.from(e.target.files).filter((f) => f.size <= maxSize));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason || !description.trim()) return;
    // TODO: yahan API call karein (contract.id, reason, description, files)
    setScheduleOpen(false);
    setShowSuccess(true);
  };

  const handleGoBack = () => {
    setShowSuccess(false);
    resetForm();
  };

  // Header back: renew step se details par, warna list par
  const handleHeaderBack = () => {
    if (renewOpen) {
      setRenewOpen(false);
      setRenewChoice('same');
    } else {
      onBack();
    }
  };

  const handleContinueRenew = () => {
    if (renewChoice === 'same') {
      // TODO: same vendor ke saath renew flow (contract.id)
    } else {
      // TODO: vendor list / selection page kholein
    }
  };

  return (
    <>
      <div className="disputes-container">
        {/* Header */}
        <div className="disputes-header">
          <button className="disputes-back-btn" onClick={handleHeaderBack} type="button">
            <BackIcon />
          </button>
          <div className="disputes-header-text">
            <h1 className="disputes-title details">Contract Details</h1>
            <p className="disputes-subtitle">ID: {contract.dspId}</p>
          </div>

          <div className="disputes-menu-wrap" ref={menuRef}>
            <button
              className="disputes-more-btn"
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <MoreIcon />
            </button>
            {menuOpen && (
              <div className="disputes-menu">
                <button type="button" className="disputes-menu-item" onClick={handleNeedHelp}>
                  <span className="disputes-menu-icon"><HelpIcon /></span>
                  Need Help
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="details-body">
          {/* Summary */}
          <section className="details-card">
            <div className="amc-summary-head">
              <div className="amc-summary-text">
                <h2 className="amc-summary-name">{contract.siteName}</h2>
                <p className="amc-summary-plan">{contract.plan}</p>
              </div>
              <span className={`amc-badge ${contract.status}`}>{contract.status.toUpperCase()}</span>
            </div>
            <div className="details-card-divider" />
            <div className="details-row">
              <span className="details-key">Validity</span>
              <span className="details-value">{contract.validity}</span>
            </div>
            <div className="details-row">
              <span className="details-key">Contract Id</span>
              <span className="details-value">{contract.contractId}</span>
            </div>
            <div className="amc-details-progress">
              <Progress consumed={contract.consumed} total={contract.total} />
            </div>
          </section>

          {renewOpen ? (
            /* Renew: vendor choice */
            <div className="amc-renew-options" role="radiogroup" aria-label="Renew options">
              {renewOptions.map((opt) => {
                const selected = renewChoice === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`amc-renew-option ${selected ? 'selected' : ''}`}
                    onClick={() => setRenewChoice(opt.value)}
                  >
                    <span className="amc-renew-option-text">
                      <span className="amc-renew-option-title">{opt.title}</span>
                      <span className="amc-renew-option-desc">{opt.desc(contract.vendor)}</span>
                    </span>
                    <span className="amc-radio" />
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              {/* Plan Details */}
              <section className="details-card">
                <h2 className="details-card-title">Plan Details</h2>
                <div className="details-card-divider" />
                <div className="details-row">
                  <span className="details-key">Vendor</span>
                  <span className="details-value">{contract.vendor}</span>
                </div>
                <div className="details-row">
                  <span className="details-key">Total Visits</span>
                  <span className="details-value">{contract.totalVisits}</span>
                </div>
                <div className="details-row">
                  <span className="details-key">Coverage</span>
                  <span className="details-value">{contract.coverage}</span>
                </div>
                <div className="details-row">
                  <span className="details-key">Cost</span>
                  <span className="details-value">{contract.cost}</span>
                </div>
                {!isExpired && (
                  <div className="details-row">
                    <span className="details-key">Next Visit</span>
                    <span className="details-value">{contract.planNextVisit}</span>
                  </div>
                )}
              </section>

              {/* Vendor's Visit (expired mein nahi dikhega) */}
              {!isExpired && (
                <section className="details-card">
                  <h2 className="details-card-title">Vendor’s Visit</h2>
                  <div className="details-card-divider" />
                  {contract.visits.map((v) => (
                    <div key={v.label} className="details-row">
                      <span className="details-key">{v.label}</span>
                      <span className="details-value amc-visit-value">
                        {v.date}
                        <span className="amc-visit-icon"><DocIcon /></span>
                      </span>
                    </div>
                  ))}
                  {contract.visits.length === 0 && (
                    <p className="amc-no-visits">No visits yet</p>
                  )}
                </section>
              )}
            </>
          )}
        </div>

        {/* Footer buttons */}
        {isActive && (
          <div className="amc-footer">
            <button type="button" className="dlp-submit-btn" onClick={() => setScheduleOpen(true)}>
              Schedule A Visit
            </button>
          </div>
        )}

        {isExpired && !renewOpen && (
          <div className="amc-footer">
            <button type="button" className="amc-renew-btn" onClick={() => setRenewOpen(true)}>
              Renew Plan
            </button>
          </div>
        )}

        {isExpired && renewOpen && (
          <div className="amc-footer">
            <button type="button" className="dlp-submit-btn" onClick={handleContinueRenew}>
              Continue
            </button>
          </div>
        )}
      </div>

      {/* Schedule Visit modal */}
      {scheduleOpen && (
        <div className="dlp-overlay" onClick={closeSchedule}>
          <div className="dlp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dlp-modal-header">
              <div className="dlp-modal-heading">
                <h2 className="dlp-modal-title">Schedule Visit</h2>
                <p className="amc-modal-sub">
                  {contract.siteName} • ID: {contract.refId}
                </p>
              </div>
              <button className="dlp-modal-close" type="button" onClick={closeSchedule}>
                <CloseIcon />
              </button>
            </div>

            <form className="dlp-modal-body" onSubmit={handleSubmit}>
              <CustomDropdown
                label="Visit Reason"
                placeholder="Select"
                options={visitReasons}
                value={reason}
                onChange={setReason}
              />

              <div className="dlp-field">
                <label className="dlp-label" htmlFor="amc-description">Description</label>
                <textarea
                  id="amc-description"
                  className="dlp-textarea"
                  placeholder="Explain us here..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="dlp-field">
                <span className="dlp-label">Upload Photo ( if any )</span>
                <button
                  type="button"
                  className="dlp-upload"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <span className="dlp-upload-icon"><UploadIcon /></span>
                  <span className="dlp-upload-title">Tap to upload</span>
                  <span className="dlp-upload-hint">Supports PDF, JPG, PNG up to 10MB</span>
                  {files.length > 0 && (
                    <span className="dlp-upload-files">{files.map((f) => f.name).join(', ')}</span>
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  multiple
                  hidden
                  onChange={handleFiles}
                />
              </div>

              <button
                type="submit"
                className="dlp-submit-btn"
                disabled={!reason || !description.trim()}
              >
                Submit <ArrowRightIcon />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Success screen */}
      {showSuccess && (
        <div className="dlp-success">
          <div className="dlp-success-ring">
            <div className="dlp-success-ring-inner">
              <BigCheckIcon />
            </div>
          </div>
          <h2 className="dlp-success-title">Visit Schedule Successfully</h2>
          <p className="dlp-success-text">
            Your visit has been successfully scheduled.
            <br />
            We look forward to seeing you.
          </p>
          <button type="button" className="dlp-success-btn" onClick={handleGoBack}>
            Go Back
          </button>
        </div>
      )}
    </>
  );
}

/* ---------- Pending request: bids received ---------- */
function BidsDetails({ request, onBack }) {
  const [sortKey, setSortKey] = useState('newest');
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) setSortOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // TODO: API se request.id ki bids
  const bids = [...sampleBids.slice(0, request.bids)].sort((x, y) => {
    if (sortKey === 'lowest') return x.monthly - y.monthly;
    if (sortKey === 'rating') return y.rating - x.rating;
    return new Date(y.postedAt) - new Date(x.postedAt);
  });

  const sortLabel = sortOptions.find((o) => o.key === sortKey).label;

  const handleAsk = (bid) => {
    // TODO: vendor se question / chat kholein (request.id, bid.id)
  };
  const handleFinalize = (bid) => {
    // TODO: vendor finalize API call (request.id, bid.id)
  };
  const handleViewDoc = (bid) => {
    // TODO: bid ka document kholein
  };

  return (
    <div className="disputes-container">
      <div className="disputes-header">
        <button className="disputes-back-btn" onClick={onBack} type="button">
          <BackIcon />
        </button>
        <div className="disputes-header-text">
          <h1 className="disputes-title details">Bids Received • {request.bids}</h1>
          <p className="disputes-subtitle">{request.siteName} • ID: {request.refId}</p>
        </div>
        <button className="disputes-more-btn" type="button">
          <MoreIcon />
        </button>
      </div>

      <div className="details-body">
        <div className="amc-bids-toolbar">
          <span className="amc-verified-pill">
            <span className="amc-verified-icon"><VerifiedIcon /></span>
            All bids ZBE-verified
          </span>

          <div className="amc-sort-wrap" ref={sortRef}>
            <button type="button" className="amc-sort-btn" onClick={() => setSortOpen((o) => !o)}>
              Sort: {sortLabel}
              <span className="amc-sort-arrow"><ArrowDownIcon /></span>
            </button>
            {sortOpen && (
              <div className="amc-sort-menu">
                {sortOptions.map((o) => (
                  <button
                    key={o.key}
                    type="button"
                    className={`amc-sort-item ${sortKey === o.key ? 'active' : ''}`}
                    onClick={() => { setSortKey(o.key); setSortOpen(false); }}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {bids.map((b) => (
          <section key={b.id} className="amc-bid-card">
            <div className="amc-bid-head">
              <span className="amc-bid-initials">{b.initials}</span>
              <div className="amc-bid-vendor">
                <span className="amc-bid-name">{b.vendor}</span>
                <span className="amc-bid-meta">
                  <span className="amc-star"><StarIcon /></span>
                  <b>{b.rating}</b> ({b.reviews}) • {b.exp} yrs exp
                </span>
              </div>
              <button type="button" className="amc-bid-doc" onClick={() => handleViewDoc(b)}>
                <DocIcon />
              </button>
            </div>

            <div className="amc-bid-monthly">{fmt(b.monthly)}/mo</div>

            <div className="amc-card-divider" />

            <div className="amc-chips">
              <span className="amc-chip">Full Payment (12 mo): <b>{fmt(b.monthly * 12)}</b></span>
              <span className="amc-chip">Total Visit Per Year: <b>{b.visits}</b></span>
              <span className="amc-chip">Coverage: <b>{b.coverage}</b></span>
            </div>

            <div className="amc-bid-actions">
              <button type="button" className="amc-bid-btn outline" onClick={() => handleAsk(b)}>
                Ask a question
              </button>
              <button type="button" className="amc-bid-btn solid" onClick={() => handleFinalize(b)}>
                Finalize Vendor
              </button>
            </div>
          </section>
        ))}
        {bids.length === 0 && <p className="amc-no-visits">No bids yet</p>}
      </div>
    </div>
  );
}

/* ---------- Page (list) ---------- */
export default function AnnualMaintenance({ onBack }) {
  const [activeTab, setActiveTab] = useState('active');
  const [selected, setSelected] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Post Contract flow
  const [postOpen, setPostOpen] = useState(false);
  const [postStep, setPostStep] = useState(1);
  const [project, setProject] = useState(null);
  const [duration, setDuration] = useState('');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState([]);
  const [showPostSuccess, setShowPostSuccess] = useState(false);
  const fileInputRef = useRef(null);

  if (selected) {
    return <ContractDetails contract={selected} onBack={() => setSelected(null)} />;
  }

  if (selectedRequest) {
    return <BidsDetails request={selectedRequest} onBack={() => setSelectedRequest(null)} />;
  }

  const countOf = (key) =>
    key === 'pending'
      ? postedRequests.length
      : contracts.filter((c) => c.status === key).length;
  const visible = contracts.filter((c) => c.status === activeTab);

  const resetPost = () => {
    setPostStep(1);
    setProject(null);
    setDuration('');
    setNotes('');
    setFiles([]);
  };

  const handleAdd = () => {
    resetPost();
    setPostOpen(true);
  };

  const closePost = () => {
    setPostOpen(false);
    resetPost();
  };

  const handleSelectProject = (p) => {
    setProject(p);
    setPostStep(2);
  };

  const handleAddNewProject = () => {
    // TODO: naya project add karne ka flow
  };

  const handleFiles = (e) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    setFiles(Array.from(e.target.files).filter((f) => f.size <= maxSize));
  };

  const handlePostSubmit = (e) => {
    e.preventDefault();
    if (!duration) return;
    // TODO: yahan API call karein (project.id, duration, files, notes)
    setPostOpen(false);
    setShowPostSuccess(true);
  };

  const handlePostGoBack = () => {
    setShowPostSuccess(false);
    resetPost();
    setActiveTab('pending');
  };

  const handleOpenBids = (request) => setSelectedRequest(request);

  return (
    <>
      <div className="dlp-container">
        {/* Header */}
        <div className="dlp-header">
          <button className="dlp-back-btn" onClick={onBack} type="button">
            <BackIcon />
          </button>
          <h1 className="dlp-title">Annual Maintenance Contract</h1>
          <button className="amc-add-btn" type="button" onClick={handleAdd}>
            <PlusIcon />
          </button>
        </div>

        {/* Tabs */}
        <div className="dlp-tabs">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`dlp-tab ${activeTab === t.key ? 'active' : ''}`}
              onClick={() => setActiveTab(t.key)}
            >
              {t.label} ({countOf(t.key)})
            </button>
          ))}
        </div>

        {/* List */}
        <div className="dlp-list">
          {activeTab === 'pending' ? (
            <>
              {postedRequests.map((r) => (
                <div
                  key={r.id}
                  className="amc-card bid"
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpenBids(r)}
                  onKeyDown={(e) => e.key === 'Enter' && handleOpenBids(r)}
                >
                  <div className="amc-card-top">
                    <div className="dlp-card-icon">
                      {r.type === 'battery' ? <BatteryBoltIcon /> : <SolarPanelIcon />}
                    </div>
                    <div className="dlp-card-info">
                      <h3 className="dlp-card-title">{r.title}</h3>
                      <p className="dlp-card-meta">{r.specs}</p>
                    </div>
                  </div>

                  <div className="amc-card-divider" />

                  <div className="amc-bid-row">
                    <Bidders bidders={r.bidders} total={r.bids} />
                    <span className="amc-bid-price">{r.price}<small>/mo</small></span>
                  </div>
                </div>
              ))}
              {postedRequests.length === 0 && <p className="dlp-empty">No contracts found</p>}
            </>
          ) : (
            <>
              {visible.map((c) => (
                <div
                  key={c.id}
                  className="amc-card"
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelected(c)}
                  onKeyDown={(e) => e.key === 'Enter' && setSelected(c)}
                >
                  <div className="amc-card-top">
                    <div className="dlp-card-icon"><SunIcon /></div>
                    <div className="dlp-card-info">
                      <h3 className="dlp-card-title">{c.title}</h3>
                      <p className="dlp-card-meta">{c.plan}</p>
                    </div>
                  </div>

                  <div className="amc-card-divider" />

                  <div className="amc-card-row">
                    <span>Valid: {c.validity}</span>
                    {c.status !== 'expired' && (
                      <span className="amc-next">Next Visit: <b>{c.nextVisit}</b></span>
                    )}
                  </div>

                  <div className="amc-card-divider" />

                  <Progress consumed={c.consumed} total={c.total} />
                </div>
              ))}
              {visible.length === 0 && <p className="dlp-empty">No contracts found</p>}
            </>
          )}
        </div>
      </div>

      {/* Post Contract modal */}
      {postOpen && (
        <div className="dlp-overlay" onClick={closePost}>
          <div className="dlp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dlp-modal-header">
              <div className="dlp-modal-heading">
                <h2 className="dlp-modal-title">Post Contract</h2>
                <p className="amc-step">Step {postStep}</p>
              </div>
              <button className="dlp-modal-close" type="button" onClick={closePost}>
                <CloseIcon />
              </button>
            </div>

            {postStep === 1 ? (
              /* Step 1: project select */
              <div className="dlp-modal-body">
                <div className="amc-project-list">
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="amc-project-card"
                      onClick={() => handleSelectProject(p)}
                    >
                      <span className="amc-project-icon"><SunIcon /></span>
                      <span className="amc-project-info">
                        <span className="amc-project-title">{p.title}</span>
                        <span className="amc-project-meta">{p.specs}</span>
                      </span>
                      <span className="amc-project-chevron"><ChevronRightIcon /></span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="amc-renew-btn amc-add-project-btn"
                  onClick={handleAddNewProject}
                >
                  <PlusIcon /> Add New Project
                </button>
              </div>
            ) : (
              /* Step 2: duration, upload, notes */
              <form className="dlp-modal-body" onSubmit={handlePostSubmit}>
                <CustomDropdown
                  label="Contract Duration"
                  placeholder="Select Duration"
                  options={durations}
                  value={duration}
                  onChange={setDuration}
                />

                <div className="dlp-field">
                  <span className="dlp-label">Upload Photo or Documents</span>
                  <button
                    type="button"
                    className="dlp-upload"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <span className="dlp-upload-icon"><UploadIcon /></span>
                    <span className="dlp-upload-title">Tap to upload</span>
                    <span className="dlp-upload-hint">Supports PDF, JPG, PNG up to 10MB</span>
                    {files.length > 0 && (
                      <span className="dlp-upload-files">{files.map((f) => f.name).join(', ')}</span>
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    multiple
                    hidden
                    onChange={handleFiles}
                  />
                </div>

                <div className="dlp-field">
                  <label className="dlp-label" htmlFor="amc-notes">Additional Notes</label>
                  <textarea
                    id="amc-notes"
                    className="dlp-textarea"
                    placeholder="Explain us here..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <button type="submit" className="dlp-submit-btn" disabled={!duration}>
                  Submit <ArrowRightIcon />
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Success screen */}
      {showPostSuccess && (
        <div className="dlp-success">
          <div className="dlp-success-ring">
            <div className="dlp-success-ring-inner">
              <BigCheckIcon />
            </div>
          </div>
          <h2 className="dlp-success-title">Annual Maintenance Posted Successfully</h2>
          <p className="dlp-success-text">
            Your annual maintenance request has been posted successfully.
            <br />
            Our team will review it and get back to you shortly.
          </p>
          <button type="button" className="dlp-success-btn" onClick={handlePostGoBack}>
            Go Back
          </button>
        </div>
      )}
    </>
  );
}