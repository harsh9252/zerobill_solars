import React, { useState, useRef, useEffect, useCallback } from 'react';
import '../styles/AnnualMaintenance.css';
import '../styles/DefectLiability.css'; // header, tabs, modal, success reuse
import '../styles/Disputes.css';
import '../styles/Responsive.css';       // details cards reuse
import '../styles/CustomerTheme.css';       // details cards reuse
import CustomDropdown from '../../components/CustomDropdown';
import BidUnlockModal from './BidUnlockModal';
import {
  getAmcConfig,
  getAmcPlans,
  subscribeAmcPlan,
  createAmcRequirement,
  listAmcRequirements,
  listAmcSubscriptions,
  getAmcSubscriptionDetail,
  scheduleAmcVisitByCustomer,
  renewAmcSubscription,
  downloadAmcVisitReport,
} from '../../api/amc';
import { listMyProjects } from '../../api/projects';
import {
  getRequirementBids,
  unlockRequirementBids,
  requestBidInfo,
  finalizeBid,
  getBidFileUrl,
} from '../../api/bids';
import { fetchAuthorizedFileUrl } from '../../api/client';

const sortOptions = [
  { key: 'newest', label: 'Newest Bids' },
  { key: 'lowest', label: 'Lowest Price' },
  { key: 'rating', label: 'Top Rated' },
];

const fmt = (n) => `₹${Math.round(Number(n || 0)).toLocaleString('en-IN')}`;

const formatDateLong = (dt) => {
  if (!dt) return '—';
  return new Date(dt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const durations = [
  { value: '6', label: '6 Months' },
  { value: '12', label: '1 Year' },
  { value: '24', label: '2 Years' },
  { value: '36', label: '3 Years' },
];

const propertyTypes = [
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'industrial', label: 'Industrial' },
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
    desc: (vendor) => `Renew your contract with ${vendor || 'your current vendor'} under the same or updated terms.`,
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
    <path d="M7 3h7l4 4v14H7V3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M10 12h5M10 16h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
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

const pickDropdownVal = (v) => {
  if (v && v.target) return v.target.value;
  if (v && typeof v === 'object') return v.value ?? v.label ?? '';
  return v || '';
};

function mapSubscriptionForUi(sub) {
  const visits = Array.isArray(sub.visits) ? sub.visits : [];
  const coverageText = Array.isArray(sub.coverage) && sub.coverage.length
    ? sub.coverage.join(', ')
    : 'Standard Solar Maintenance';
  const durationMonths = Number(sub.durationMonths || 12);
  const totalCost = Number(sub.totalCost || 0);

  return {
    ...sub,
    title: sub.siteName || `Solar Array - ${sub.capacityKw || ''} kW`,
    plan: sub.planName || 'Custom Bid Plan',
    consumed: Number(sub.consumedVisits || 0),
    total: Number(sub.totalVisits || visits.length || 0),
    dspId: sub.contractCode,
    refId: sub.projectCode || sub.requirementCode || sub.contractCode,
    contractId: sub.contractCode,
    vendor: sub.vendorName || 'Pending Vendor Assignment',
    totalVisits: `${sub.totalVisits || visits.length || 0} Visits / Year`,
    coverage: coverageText,
    cost: `${fmt(totalCost)} / ${durationMonths} mo`,
    planNextVisit: sub.nextVisit || 'Not scheduled yet',
    visits: visits.map((v) => ({
      id: v.id,
      visitNo: v.visitNo,
      label: `Visit ${v.visitNo}`,
      status: v.status,
      reason: v.reason,
      date: v.completedOn
        ? formatDateLong(v.completedOn)
        : v.scheduledOn
          ? `Scheduled: ${formatDateLong(v.scheduledOn)}`
          : 'Pending',
      report: v.report || null,
    })),
  };
}

/* ---------- Bidders (avatars + count) ---------- */
function Bidders({ bidders = [], total = 0 }) {
  const extra = Math.max(total - 2, 0);
  return (
    <div className="amc-bidders">
      <div className="amc-avatars">
        {bidders.slice(0, 2).map((b, idx) =>
          b.avatar ? (
            <img key={`${b.name}-${idx}`} className="amc-avatar" src={b.avatar} alt={b.name} />
          ) : (
            <span key={`${b.name}-${idx}`} className="amc-avatar">{(b.name || 'V').charAt(0)}</span>
          )
        )}
        <span className="amc-avatar count">{extra > 0 ? `+${extra}` : '0'}</span>
      </div>
      <span>{total} {total === 1 ? 'bid' : 'bids'} received</span>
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
function ContractDetails({ contract: initialContract, onBack, onRefresh, onGoPending, onNeedHelp }) {
  const [contract, setContract] = useState(initialContract);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const isActive = contract.status === 'active' || contract.status === 'pending';
  const isExpired = contract.status === 'expired';

  // Schedule visit flow
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [scheduledOn, setScheduledOn] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [successTitle, setSuccessTitle] = useState('Visit Scheduled Successfully');
  const [successText, setSuccessText] = useState('Your visit has been successfully scheduled. We look forward to seeing you.');
  const fileInputRef = useRef(null);

  // Renew flow (expired contract)
  const [renewOpen, setRenewOpen] = useState(false);
  const [renewChoice, setRenewChoice] = useState('same');
  const [renewBusy, setRenewBusy] = useState(false);
  const [renewError, setRenewError] = useState('');

  useEffect(() => {
    setContract(initialContract);
    getAmcSubscriptionDetail(initialContract.id)
      .then((fresh) => {
        if (fresh) setContract(mapSubscriptionForUi(fresh));
      })
      .catch(() => { });
  }, [initialContract]);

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
    onNeedHelp?.();
  };

  const resetForm = () => {
    setReason('');
    setScheduledOn('');
    setDescription('');
    setFiles([]);
    setSubmitError('');
  };

  const closeSchedule = () => {
    setScheduleOpen(false);
    resetForm();
  };

  const handleFiles = (e) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    setFiles(Array.from(e.target.files).filter((f) => f.size <= maxSize));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason || !description.trim() || submitting) return;
    try {
      setSubmitting(true);
      setSubmitError('');
      const updated = await scheduleAmcVisitByCustomer(contract.id, {
        reason,
        description: description.trim(),
        scheduledOn: scheduledOn || undefined,
        files,
      });
      if (updated) setContract(mapSubscriptionForUi(updated));
      setScheduleOpen(false);
      setSuccessTitle('Visit Scheduled Successfully');
      setSuccessText('Your visit has been successfully scheduled. We look forward to seeing you.');
      setShowSuccess(true);
      onRefresh?.();
    } catch (err) {
      setSubmitError(err.message || 'Failed to schedule visit');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoBack = () => {
    setShowSuccess(false);
    resetForm();
  };

  const handleHeaderBack = () => {
    if (renewOpen) {
      setRenewOpen(false);
      setRenewChoice('same');
      setRenewError('');
    } else {
      onBack();
    }
  };

  const handleDownloadReport = async (visit) => {
    if (!visit?.report) return;
    try {
      await downloadAmcVisitReport(
        visit.id,
        visit.report.originalName || `${contract.contractCode}-Visit-${visit.visitNo}-Report.pdf`
      );
    } catch (err) {
      alert(err.message || 'Failed to download service report');
    }
  };

  const handleContinueRenew = async () => {
    if (renewBusy) return;
    try {
      setRenewBusy(true);
      setRenewError('');
      const mode = renewChoice === 'same' ? 'same_vendor' : 'rebid';
      await renewAmcSubscription(contract.id, { mode });
      setRenewOpen(false);
      await onRefresh?.();
      if (mode === 'rebid') {
        onGoPending?.();
      } else {
        setSuccessTitle('AMC Contract Renewed');
        setSuccessText(`Your AMC contract with ${contract.vendor} has been renewed.`);
        setShowSuccess(true);
      }
    } catch (err) {
      setRenewError(err.message || 'Failed to renew AMC contract');
    } finally {
      setRenewBusy(false);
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
              <span className={`amc-badge ${contract.status}`}>{String(contract.status || 'active').toUpperCase()}</span>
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
            <>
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
              {renewError && <p style={{ color: '#DC2626', fontSize: '13px', marginTop: '8px' }}>{renewError}</p>}
            </>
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

              {/* Vendor's Visit */}
              <section className="details-card">
                <h2 className="details-card-title">Vendor’s Visit</h2>
                <div className="details-card-divider" />
                {contract.visits.map((v) => (
                  <div key={v.id || v.label} className="details-row">
                    <span className="details-key">
                      {v.label} {v.reason ? `(${v.reason})` : ''}
                    </span>
                    <span className="details-value amc-visit-value">
                      {v.date}
                      {v.report ? (
                        <button
                          type="button"
                          onClick={() => handleDownloadReport(v)}
                          title="Download Service Report"
                          className="amc-visit-icon"
                          style={{ border: 'none', cursor: 'pointer', padding: 0 }}
                        >
                          <DocIcon />
                        </button>
                      ) : (
                        <span className="amc-visit-icon" style={{ opacity: 0.35 }}><DocIcon /></span>
                      )}
                    </span>
                  </div>
                ))}
                {contract.visits.length === 0 && (
                  <p className="amc-no-visits">No visits yet</p>
                )}
              </section>
            </>
          )}
        </div>

        {/* Footer buttons */}
        {isActive && contract.status === 'active' && (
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
            <button type="button" className="dlp-submit-btn" disabled={renewBusy} onClick={handleContinueRenew}>
              {renewBusy ? 'Processing...' : 'Continue'}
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
                onChange={(v) => setReason(pickDropdownVal(v))}
              />

              <div className="dlp-field">
                <label className="dlp-label" htmlFor="amc-visit-date">Preferred Date (Optional)</label>
                <input
                  id="amc-visit-date"
                  type="date"
                  value={scheduledOn}
                  onChange={(e) => setScheduledOn(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #d1d5db', fontSize: '14px' }}
                />
              </div>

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

              {submitError && <p style={{ color: '#DC2626', fontSize: '12px', margin: 0 }}>{submitError}</p>}

              <button
                type="submit"
                className="dlp-submit-btn"
                disabled={!reason || !description.trim() || submitting}
              >
                {submitting ? 'Submitting...' : 'Submit'} <ArrowRightIcon />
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
          <h2 className="dlp-success-title">{successTitle}</h2>
          <p className="dlp-success-text">{successText}</p>
          <button type="button" className="dlp-success-btn" onClick={handleGoBack}>
            Go Back
          </button>
        </div>
      )}
    </>
  );
}

/* ---------- Pending request: bids received ---------- */
function BidsDetails({ request, onBack, onFinalized }) {
  const [sortKey, setSortKey] = useState('newest');
  const [sortOpen, setSortOpen] = useState(false);
  const [bidsData, setBidsData] = useState({ bids: [], unlocked: false, unlockFee: 200, lockedCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [askTarget, setAskTarget] = useState(null);
  const [askMessage, setAskMessage] = useState('');
  const [askBusy, setAskBusy] = useState(false);
  const [finalizeTarget, setFinalizeTarget] = useState(null);
  const [finalizeAgreed, setFinalizeAgreed] = useState(false);
  const [finalizeBusy, setFinalizeBusy] = useState(false);
  const [finalizeError, setFinalizeError] = useState('');
  const [finalizedContract, setFinalizedContract] = useState(null);
  const sortRef = useRef(null);

  const loadBids = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await getRequirementBids(request.id, { sort: sortKey });
      setBidsData({
        bids: res?.bids || [],
        unlocked: Boolean(res?.unlocked),
        unlockFee: Number(res?.unlockFee ?? 200),
        lockedCount: Number(res?.lockedCount || 0),
      });
    } catch (err) {
      setError(err.message || 'Failed to load AMC bids');
    } finally {
      setLoading(false);
    }
  }, [request.id, sortKey]);

  useEffect(() => {
    loadBids();
  }, [loadBids]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) setSortOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const sortLabel = sortOptions.find((o) => o.key === sortKey)?.label || 'Newest Bids';

  const handleUnlockConfirm = async () => {
    try {
      await unlockRequirementBids(request.id);
      setUnlockModalOpen(false);
      await loadBids();
    } catch (err) {
      alert(err.message || 'Failed to unlock bids');
    }
  };

  const handleAskSubmit = async (e) => {
    e.preventDefault();
    if (!askTarget || !askMessage.trim() || askBusy) return;
    try {
      setAskBusy(true);
      await requestBidInfo(askTarget.id, askMessage.trim());
      setAskTarget(null);
      setAskMessage('');
      await loadBids();
    } catch (err) {
      alert(err.message || 'Failed to send question');
    } finally {
      setAskBusy(false);
    }
  };

  const handleFinalizeConfirm = async () => {
    if (!finalizeTarget || !finalizeAgreed || finalizeBusy) return;
    try {
      setFinalizeBusy(true);
      setFinalizeError('');
      const res = await finalizeBid(finalizeTarget.id, { agreed: true, paymentMethod: 'online' });
      setFinalizeTarget(null);
      setFinalizedContract(res);
    } catch (err) {
      setFinalizeError(err.message || 'Failed to finalize vendor');
    } finally {
      setFinalizeBusy(false);
    }
  };

  const handleViewDoc = async (bid) => {
    const firstDoc = (bid.documents || [])[0];
    if (!firstDoc?.filePath) {
      alert('No proposal document attached to this bid.');
      return;
    }
    try {
      const url = await fetchAuthorizedFileUrl(getBidFileUrl(firstDoc.filePath));
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      alert(err.message || 'Failed to open document');
    }
  };

  if (finalizedContract) {
    return (
      <div className="dlp-success">
        <div className="dlp-success-ring">
          <div className="dlp-success-ring-inner">
            <BigCheckIcon />
          </div>
        </div>
        <h2 className="dlp-success-title">AMC Vendor Finalized!</h2>
        <p className="dlp-success-text">
          Contract <strong>{finalizedContract.contractCode}</strong> is now active with{' '}
          <strong>{finalizedContract.vendor?.companyName || 'Vendor'}</strong> ({fmt(finalizedContract.totalCost)}).
        </p>
        <button
          type="button"
          className="dlp-success-btn"
          onClick={() => {
            setFinalizedContract(null);
            onFinalized?.();
          }}
        >
          View Active Contracts
        </button>
      </div>
    );
  }

  return (
    <div className="disputes-container">
      <div className="disputes-header">
        <button className="disputes-back-btn" onClick={onBack} type="button">
          <BackIcon />
        </button>
        <div className="disputes-header-text">
          <h1 className="disputes-title details">Bids Received • {bidsData.bids.length}</h1>
          <p className="disputes-subtitle">{request.siteName} • ID: {request.refId}</p>
        </div>
        <button className="disputes-more-btn" type="button" onClick={loadBids}>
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

        {bidsData.lockedCount > 0 && !bidsData.unlocked && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '12px 14px',
              borderRadius: '12px',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              marginBottom: '12px',
            }}
          >
            <span style={{ fontSize: '13px', color: '#065f46' }}>
              <strong>{bidsData.lockedCount}</strong> bid(s) masked. Unlock all vendor proposals for{' '}
              <strong>{fmt(bidsData.unlockFee)}</strong>.
            </span>
            <button
              type="button"
              onClick={() => setUnlockModalOpen(true)}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                border: 'none',
                background: '#007E3E',
                color: '#fff',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Unlock Bids
            </button>
          </div>
        )}

        {error && <p style={{ color: '#dc2626', fontSize: '13px' }}>{error}</p>}
        {loading && <p className="amc-no-visits">Loading bids...</p>}

        {!loading && bidsData.bids.map((b) => {
          if (b.masked) {
            return (
              <section key={b.id} className="amc-bid-card">
                <div className="amc-bid-head">
                  <span className="amc-bid-initials">**</span>
                  <div className="amc-bid-vendor">
                    <span className="amc-bid-name">{b.vendorName}</span>
                    <span className="amc-bid-meta">Masked Proposal • Pay unlock fee to compare</span>
                  </div>
                </div>
                <div className="amc-bid-actions" style={{ marginTop: '12px' }}>
                  <button type="button" className="amc-bid-btn solid" onClick={() => setUnlockModalOpen(true)}>
                    Unlock for {fmt(bidsData.unlockFee)}
                  </button>
                </div>
              </section>
            );
          }

          const vendor = b.vendor || {};
          const months = Number(b.amcMonths || request.amcDurationMonths || 12);
          const monthly = b.monthlyPrice ?? Math.round(Number(b.totalPrice || 0) / months);
          const fullCost = Number(b.totalPrice || monthly * months);
          const coverageStr = Array.isArray(b.amcCoverage) && b.amcCoverage.length
            ? b.amcCoverage.join(', ')
            : 'Standard Maintenance';

          return (
            <section key={b.id} className="amc-bid-card">
              <div className="amc-bid-head">
                <span className="amc-bid-initials">{vendor.initials || 'ZB'}</span>
                <div className="amc-bid-vendor">
                  <span className="amc-bid-name">{vendor.companyName || 'Vendor'}</span>
                  <span className="amc-bid-meta">
                    <span className="amc-star"><StarIcon /></span>
                    <b>{Number(vendor.rating || 0).toFixed(1)}</b> ({vendor.reviewsCount || 0}) • {vendor.experienceYears || 0} yrs exp
                  </span>
                </div>
                <button type="button" className="amc-bid-doc" onClick={() => handleViewDoc(b)} title="View document">
                  <DocIcon />
                </button>
              </div>

              <div className="amc-bid-monthly">{fmt(monthly)}/mo</div>

              <div className="amc-card-divider" />

              <div className="amc-chips">
                <span className="amc-chip">Full Payment ({months} mo): <b>{fmt(fullCost)}</b></span>
                <span className="amc-chip">Total Visit Per Year: <b>{b.amcVisits ?? '—'}</b></span>
                <span className="amc-chip">Coverage: <b>{coverageStr}</b></span>
                {b.amcResponseTime && <span className="amc-chip">Response: <b>{b.amcResponseTime}</b></span>}
                {b.amcPartsIncluded !== null && (
                  <span className="amc-chip">Parts: <b>{b.amcPartsIncluded ? 'Included' : 'Excluded'}</b></span>
                )}
              </div>

              {b.amcTerms && (
                <p style={{ fontSize: '12px', color: '#4b5563', margin: '8px 0 0' }}>{b.amcTerms}</p>
              )}

              <div className="amc-bid-actions">
                <button type="button" className="amc-bid-btn outline" onClick={() => { setAskTarget(b); setAskMessage(''); }}>
                  Ask a question
                </button>
                <button
                  type="button"
                  className="amc-bid-btn solid"
                  onClick={() => {
                    setFinalizeTarget(b);
                    setFinalizeAgreed(false);
                    setFinalizeError('');
                  }}
                >
                  Finalize Vendor
                </button>
              </div>
            </section>
          );
        })}
        {!loading && bidsData.bids.length === 0 && <p className="amc-no-visits">No verified bids yet</p>}
      </div>

      <BidUnlockModal
        isOpen={unlockModalOpen}
        onClose={() => setUnlockModalOpen(false)}
        onConfirm={handleUnlockConfirm}
      />

      {askTarget && (
        <div className="dlp-overlay" onClick={() => setAskTarget(null)}>
          <div className="dlp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dlp-modal-header">
              <div className="dlp-modal-heading">
                <h2 className="dlp-modal-title">Ask Vendor a Question</h2>
                <p className="amc-modal-sub">{askTarget.vendor?.companyName}</p>
              </div>
              <button className="dlp-modal-close" type="button" onClick={() => setAskTarget(null)}>
                <CloseIcon />
              </button>
            </div>
            <form className="dlp-modal-body" onSubmit={handleAskSubmit}>
              <div className="dlp-field">
                <label className="dlp-label">Your Question</label>
                <textarea
                  className="dlp-textarea"
                  placeholder="Ask about spare parts, visit schedule, or coverage..."
                  value={askMessage}
                  onChange={(e) => setAskMessage(e.target.value)}
                />
              </div>
              <button type="submit" className="dlp-submit-btn" disabled={!askMessage.trim() || askBusy}>
                {askBusy ? 'Sending...' : 'Send Question'} <ArrowRightIcon />
              </button>
            </form>
          </div>
        </div>
      )}

      {finalizeTarget && (
        <div className="dlp-overlay" onClick={() => setFinalizeTarget(null)}>
          <div className="dlp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dlp-modal-header">
              <div className="dlp-modal-heading">
                <h2 className="dlp-modal-title">Finalize AMC Vendor</h2>
                <p className="amc-modal-sub">{finalizeTarget.vendor?.companyName}</p>
              </div>
              <button className="dlp-modal-close" type="button" onClick={() => setFinalizeTarget(null)}>
                <CloseIcon />
              </button>
            </div>
            <div className="dlp-modal-body">
              <div className="details-card" style={{ marginBottom: '12px' }}>
                <div className="details-row">
                  <span className="details-key">Monthly Price</span>
                  <span className="details-value">{fmt(finalizeTarget.monthlyPrice)}/mo</span>
                </div>
                <div className="details-row">
                  <span className="details-key">Total Contract Cost</span>
                  <span className="details-value">{fmt(finalizeTarget.totalPrice)}</span>
                </div>
                <div className="details-row">
                  <span className="details-key">Visits / Year</span>
                  <span className="details-value">{finalizeTarget.amcVisits ?? '—'}</span>
                </div>
              </div>

              <label style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '13px', marginBottom: '12px' }}>
                <input
                  type="checkbox"
                  checked={finalizeAgreed}
                  onChange={(e) => setFinalizeAgreed(e.target.checked)}
                />
                <span>I agree to the ZBE AMC terms and authorize contract creation.</span>
              </label>

              {finalizeError && <p style={{ color: '#dc2626', fontSize: '12px', margin: '0 0 8px' }}>{finalizeError}</p>}

              <button
                type="button"
                className="dlp-submit-btn"
                disabled={!finalizeAgreed || finalizeBusy}
                onClick={handleFinalizeConfirm}
              >
                {finalizeBusy ? 'Finalizing...' : 'Confirm & Activate AMC'} <ArrowRightIcon />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Page (list) ---------- */
export default function AnnualMaintenance({ onBack, onNeedHelp, onNavigate }) {
  const [activeTab, setActiveTab] = useState('active');
  const [selected, setSelected] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showPlansModal, setShowPlansModal] = useState(false);

  const [amcConfig, setAmcConfig] = useState({ amcMode: 'bidding', biddingEnabled: true, plansEnabled: false });
  const [plans, setPlans] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [postedRequests, setPostedRequests] = useState([]);
  const [customerProjects, setCustomerProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Post Contract flow
  const [postOpen, setPostOpen] = useState(false);
  const [postStep, setPostStep] = useState(1);
  const [project, setProject] = useState(null);
  const [isNewSite, setIsNewSite] = useState(false);
  const [siteName, setSiteName] = useState('');
  const [propertyType, setPropertyType] = useState('residential');
  const [capacityKw, setCapacityKw] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [duration, setDuration] = useState('');
  const [visitsPerYear, setVisitsPerYear] = useState('6');
  const [coverageInput, setCoverageInput] = useState('Panel Cleaning, Inverter Check');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [showPostSuccess, setShowPostSuccess] = useState(false);
  const fileInputRef = useRef(null);

  // Fixed Plan subscribe modal
  const [planToBuy, setPlanToBuy] = useState(null);
  const [planProjectId, setPlanProjectId] = useState('');
  const [planSiteName, setPlanSiteName] = useState('');
  const [planCapacityKw, setPlanCapacityKw] = useState('');
  const [planCity, setPlanCity] = useState('');
  const [planState, setPlanState] = useState('');
  const [planBusy, setPlanBusy] = useState(false);
  const [planError, setPlanError] = useState('');

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [cfgRes, subRes, reqRes, projRes] = await Promise.all([
        getAmcConfig().catch(() => ({ amcMode: 'bidding', biddingEnabled: true, plansEnabled: false })),
        listAmcSubscriptions({ limit: 50 }).catch(() => ({ items: [] })),
        listAmcRequirements({ limit: 50 }).catch(() => ({ items: [] })),
        listMyProjects({ limit: 50 }).catch(() => ({ items: [] })),
      ]);
      const cfg = cfgRes || { amcMode: 'bidding', biddingEnabled: true, plansEnabled: false };
      setAmcConfig(cfg);
      if (cfg.plansEnabled) {
        const pRes = await getAmcPlans().catch(() => ({ items: [] }));
        setPlans(pRes?.items || []);
      } else {
        setPlans([]);
      }
      setContracts((subRes?.items || []).map(mapSubscriptionForUi));
      const pendingReqs = (reqRes?.items || [])
        .filter((r) => !['finalized', 'cancelled'].includes(r.status))
        .map((r) => ({
          id: r.id,
          type: r.includesBattery ? 'battery' : 'panel',
          title: r.siteName || r.title || 'Solar AMC',
          specs: [
            r.capacityKw ? `${r.capacityKw} kW` : null,
            r.propertyType ? r.propertyType.charAt(0).toUpperCase() + r.propertyType.slice(1) : null,
            r.city || r.state,
          ]
            .filter(Boolean)
            .join(' • '),
          siteName: r.siteName || r.title,
          refId: r.requirementCode || `REQ-${r.id}`,
          amcDurationMonths: r.amcDurationMonths || 12,
          bids: Number(r.bidsCount || 0),
          price: r.lowestMonthlyPrice ? fmt(r.lowestMonthlyPrice) : 'Awaiting Bids',
          bidders: r.bidders || [],
          status: r.status,
        }));
      setPostedRequests(pendingReqs);
      setCustomerProjects(projRes?.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (selected) {
    return (
      <ContractDetails
        contract={selected}
        onBack={() => setSelected(null)}
        onRefresh={loadAll}
        onGoPending={() => {
          setSelected(null);
          setActiveTab('pending');
        }}
        onNeedHelp={onNeedHelp}
      />
    );
  }

  if (selectedRequest) {
    return (
      <BidsDetails
        request={selectedRequest}
        onBack={() => setSelectedRequest(null)}
        onFinalized={() => {
          setSelectedRequest(null);
          setActiveTab('active');
          loadAll();
        }}
      />
    );
  }

  const activeContracts = contracts.filter((c) => ['active', 'pending'].includes(c.status));
  const expiredContracts = contracts.filter((c) => ['expired', 'cancelled'].includes(c.status));
  const countOf = (key) =>
    key === 'pending'
      ? postedRequests.length
      : key === 'active'
        ? activeContracts.length
        : expiredContracts.length;
  const visible = activeTab === 'active' ? activeContracts : expiredContracts;

  const resetPost = () => {
    setPostStep(1);
    setProject(null);
    setIsNewSite(false);
    setSiteName('');
    setPropertyType('residential');
    setCapacityKw('');
    setCity('');
    setStateName('');
    setDuration('');
    setVisitsPerYear('6');
    setCoverageInput('Panel Cleaning, Inverter Check');
    setNotes('');
    setFiles([]);
    setSubmitError('');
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
    setIsNewSite(false);
    setSiteName(p.title || '');
    setPropertyType(p.propertyType || 'residential');
    setCapacityKw(p.capacityKw ? String(p.capacityKw) : '');
    setCity(p.city || '');
    setStateName(p.state || '');
    setPostStep(2);
  };

  const handleAddNewProject = () => {
    if (onNavigate) {
      onNavigate('/post-requirement');
    } else {
      // Fallback to the old behavior if no navigate function is provided
      setProject(null);
      setIsNewSite(true);
      setPostStep(2);
    }
  };

  const handleFiles = (e) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    setFiles(Array.from(e.target.files).filter((f) => f.size <= maxSize));
  };

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    if (!duration || submitting) return;
    const cov = coverageInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!project && (!siteName.trim() || !capacityKw || !city.trim() || !stateName.trim())) {
      setSubmitError('Please enter site name, capacity (kW), city, and state.');
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError('');
      await createAmcRequirement({
        projectId: project?.id || undefined,
        title: siteName.trim() || project?.title || 'Solar AMC Contract',
        siteName: siteName.trim() || project?.title,
        propertyType: propertyType || project?.propertyType || 'residential',
        capacityKw: Number(capacityKw || project?.capacityKw || 5),
        city: city.trim() || project?.city,
        state: stateName.trim() || project?.state,
        amcDurationMonths: Number(duration),
        amcVisitsPerYear: Number(visitsPerYear || 6),
        amcCoverage: cov,
        notes: notes.trim() || undefined,
        files,
      });
      setPostOpen(false);
      setShowPostSuccess(true);
      await loadAll();
    } catch (err) {
      setSubmitError(err.message || 'Failed to post AMC requirement');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePostGoBack = () => {
    setShowPostSuccess(false);
    resetPost();
    setActiveTab('pending');
  };

  const handleSubscribePlan = async (e) => {
    e.preventDefault();
    if (!planToBuy || planBusy) return;
    try {
      setPlanBusy(true);
      setPlanError('');
      await subscribeAmcPlan({
        planId: planToBuy.id,
        ...(planProjectId ? { projectId: Number(planProjectId) } : {}),
        siteName: planSiteName.trim() || undefined,
        capacityKw: planCapacityKw ? Number(planCapacityKw) : undefined,
        city: planCity.trim() || undefined,
        state: planState.trim() || undefined,
      });
      setPlanToBuy(null);
      setActiveTab('active');
      await loadAll();
    } catch (err) {
      setPlanError(err.message || 'Failed to subscribe to plan');
    } finally {
      setPlanBusy(false);
    }
  };

  return (
    <>
      <div className="dlp-container">
        {/* Header */}
        <div className="dlp-header">
          <button className="dlp-back-btn" onClick={onBack} type="button">
            <BackIcon />
          </button>
          <h1 className="dlp-title">Annual Maintenance Contract</h1>
          <div className="amc-header-actions">
            {amcConfig.plansEnabled && plans.length > 0 && (
              <button
                className="amc-view-plans-btn"
                type="button"
                onClick={() => setShowPlansModal(true)}
                title="View Fixed Plans"
              >
                View Plans
              </button>
            )}
            {amcConfig.biddingEnabled && (
              <button className="amc-add-btn" type="button" onClick={handleAdd} title="Post AMC Contract">
                <PlusIcon />
              </button>
            )}
          </div>
        </div>

        {/* Fixed Plans Section - Now Hidden, opens in modal */}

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
          {loading && <p className="dlp-empty">Loading AMC data...</p>}

          {!loading && activeTab === 'pending' && (
            <>
              {postedRequests.map((r) => (
                <div
                  key={r.id}
                  className="amc-card bid"
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedRequest(r)}
                  onKeyDown={(e) => e.key === 'Enter' && setSelectedRequest(r)}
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
                    <span className="amc-bid-price">
                      {r.price}
                      {r.price !== 'Awaiting Bids' && <small>/mo</small>}
                    </span>
                  </div>
                </div>
              ))}
              {postedRequests.length === 0 && <p className="dlp-empty">No pending AMC requirements</p>}
            </>
          )}

          {!loading && activeTab !== 'pending' && (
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
                      <p className="dlp-card-meta">{c.plan} • {c.contractCode}</p>
                    </div>
                  </div>

                  <div className="amc-card-divider" />

                  <div className="amc-card-row">
                    <span>Valid: {c.validity}</span>
                    {c.status !== 'expired' && (
                      <span className="amc-next">Next Visit: <b>{c.planNextVisit}</b></span>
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
                  {customerProjects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="amc-project-card"
                      onClick={() => handleSelectProject(p)}
                    >
                      <span className="amc-project-icon"><SunIcon /></span>
                      <span className="amc-project-info">
                        <span className="amc-project-title">{p.title}</span>
                        <span className="amc-project-meta">
                          {[p.capacityKw ? `${p.capacityKw} kW` : null, p.propertyType, p.city].filter(Boolean).join(' • ')}
                        </span>
                      </span>
                      <span className="amc-project-chevron"><ChevronRightIcon /></span>
                    </button>
                  ))}
                  {customerProjects.length === 0 && (
                    <p className="dlp-empty" style={{ marginBottom: '10px' }}>
                      No existing ZBE projects yet. Add your installation details below.
                    </p>
                  )}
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
              /* Step 2: duration, visits, coverage, upload, notes */
              <form className="dlp-modal-body" onSubmit={handlePostSubmit}>
                {(isNewSite || !project) && (
                  <>
                    <div className="dlp-field">
                      <label className="dlp-label">Site / Installation Name *</label>
                      <input
                        type="text"
                        value={siteName}
                        onChange={(e) => setSiteName(e.target.value)}
                        placeholder="e.g. Green Villa Rooftop"
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #d1d5db' }}
                      />
                    </div>
                    <CustomDropdown
                      label="Property Type"
                      placeholder="Select Property Type"
                      options={propertyTypes}
                      value={propertyType}
                      onChange={(v) => setPropertyType(pickDropdownVal(v))}
                    />
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <div className="dlp-field">
                        <label className="dlp-label">Capacity (kW) *</label>
                        <input
                          type="number"
                          min="1"
                          step="0.5"
                          value={capacityKw}
                          onChange={(e) => setCapacityKw(e.target.value)}
                          placeholder="e.g. 10"
                          style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #d1d5db' }}
                        />
                      </div>
                      <div className="dlp-field">
                        <label className="dlp-label">City *</label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g. Pune"
                          style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #d1d5db' }}
                        />
                      </div>
                    </div>
                    <div className="dlp-field">
                      <label className="dlp-label">State *</label>
                      <input
                        type="text"
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        placeholder="e.g. Maharashtra"
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #d1d5db' }}
                      />
                    </div>
                  </>
                )}

                <CustomDropdown
                  label="Contract Duration"
                  placeholder="Select Duration"
                  options={durations}
                  value={duration}
                  onChange={(v) => setDuration(pickDropdownVal(v))}
                />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px' }}>
                  <div className="dlp-field">
                    <label className="dlp-label">Visits / Year</label>
                    <input
                      type="number"
                      min="1"
                      max="52"
                      value={visitsPerYear}
                      onChange={(e) => setVisitsPerYear(e.target.value)}
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #d1d5db' }}
                    />
                  </div>
                  <div className="dlp-field">
                    <label className="dlp-label">Coverage (comma separated)</label>
                    <input
                      type="text"
                      value={coverageInput}
                      onChange={(e) => setCoverageInput(e.target.value)}
                      placeholder="Panel Cleaning, Inverter Check"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #d1d5db' }}
                    />
                  </div>
                </div>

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

                {submitError && <p style={{ color: '#dc2626', fontSize: '12px', margin: 0 }}>{submitError}</p>}

                <button type="submit" className="dlp-submit-btn" disabled={!duration || submitting}>
                  {submitting ? 'Submitting...' : 'Submit'} <ArrowRightIcon />
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Fixed Plan Subscribe modal */}
      {planToBuy && (
        <div className="dlp-overlay" onClick={() => setPlanToBuy(null)}>
          <div className="dlp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dlp-modal-header">
              <div className="dlp-modal-heading">
                <h2 className="dlp-modal-title">Subscribe: {planToBuy.name}</h2>
                <p className="amc-modal-sub">{planToBuy.visitsPerYear} visits/year • {fmt(planToBuy.ratePerKwpYear)}/kWp/yr</p>
              </div>
              <button className="dlp-modal-close" type="button" onClick={() => setPlanToBuy(null)}>
                <CloseIcon />
              </button>
            </div>
            <form className="dlp-modal-body" onSubmit={handleSubscribePlan}>
              {customerProjects.length > 0 && (
                <CustomDropdown
                  label="Link Project (Optional)"
                  placeholder="Select Project"
                  options={[
                    { value: '', label: 'External / New Site' },
                    ...customerProjects.map((p) => ({ value: String(p.id), label: `${p.title} (${p.capacityKw} kW)` })),
                  ]}
                  value={planProjectId}
                  onChange={(v) => {
                    const id = pickDropdownVal(v);
                    setPlanProjectId(id);
                    const found = customerProjects.find((p) => String(p.id) === String(id));
                    if (found) {
                      setPlanSiteName(found.title || '');
                      setPlanCapacityKw(found.capacityKw ? String(found.capacityKw) : '');
                      setPlanCity(found.city || '');
                      setPlanState(found.state || '');
                    }
                  }}
                />
              )}
              <div className="dlp-field">
                <label className="dlp-label">Site Name</label>
                <input
                  type="text"
                  value={planSiteName}
                  onChange={(e) => setPlanSiteName(e.target.value)}
                  placeholder="Green Villa Rooftop"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #d1d5db' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <div className="dlp-field">
                  <label className="dlp-label">Capacity (kW) *</label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    value={planCapacityKw}
                    onChange={(e) => setPlanCapacityKw(e.target.value)}
                    placeholder="5"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #d1d5db' }}
                  />
                </div>
                <div className="dlp-field">
                  <label className="dlp-label">City</label>
                  <input
                    type="text"
                    value={planCity}
                    onChange={(e) => setPlanCity(e.target.value)}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #d1d5db' }}
                  />
                </div>
              </div>
              <div className="dlp-field">
                <label className="dlp-label">Total Annual Cost</label>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#007E3E' }}>
                  {fmt(Number(planToBuy.ratePerKwpYear || 0) * Number(planCapacityKw || 0))}
                </div>
              </div>
              {planError && <p style={{ color: '#dc2626', fontSize: '12px', margin: 0 }}>{planError}</p>}
              <button type="submit" className="dlp-submit-btn" disabled={planBusy || !planCapacityKw}>
                {planBusy ? 'Activating...' : 'Confirm & Subscribe'} <ArrowRightIcon />
              </button>
            </form>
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
            Our team will review it and send it to eligible vendors shortly.
          </p>
          <button type="button" className="dlp-success-btn" onClick={handlePostGoBack}>
            Go Back
          </button>
        </div>
      )}

      {/* Fixed Plans Modal */}
      {showPlansModal && amcConfig.plansEnabled && plans.length > 0 && (
        <div className="amc-plans-modal-overlay" onClick={() => setShowPlansModal(false)}>
          <div className="amc-plans-modal" onClick={(e) => e.stopPropagation()}>
            <div className="amc-plans-modal-header">
              <h2 className="amc-plans-modal-title">AMC Plans</h2>
              <button
                className="dlp-modal-close"
                type="button"
                onClick={() => setShowPlansModal(false)}
              >
                <CloseIcon />
              </button>
            </div>
            <div className="amc-plans-modal-body">
              <div className="amc-plans-grid">
                {plans.map((pl) => (
                  <div key={pl.id} className="amc-plan-card">
                    <div className="amc-plan-header">
                      <div className="amc-plan-name">{pl.name}</div>
                      <span className="amc-plan-visits">{pl.visitsPerYear} visits/yr</span>
                    </div>
                    <div className="amc-plan-price">
                      {fmt(pl.ratePerKwpYear)} <small>/ kWp / yr</small>
                    </div>
                    <div className="amc-plan-coverage">
                      {(pl.coverage || []).join(' • ')}
                    </div>
                    <button
                      type="button"
                      className="amc-plan-subscribe-btn"
                      onClick={() => {
                        setPlanToBuy(pl);
                        setPlanError('');
                        const p0 = customerProjects[0];
                        setPlanProjectId(p0 ? String(p0.id) : '');
                        setPlanSiteName(p0?.title || '');
                        setPlanCapacityKw(p0?.capacityKw ? String(p0.capacityKw) : '');
                        setPlanCity(p0?.city || '');
                        setPlanState(p0?.state || '');
                        setShowPlansModal(false);
                      }}
                    >
                      Subscribe Plan
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
