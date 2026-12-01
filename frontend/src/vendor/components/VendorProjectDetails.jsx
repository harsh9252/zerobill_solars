import React, { useState, useRef, useEffect } from 'react';
import '../styles/VendorProjectDetails.css';
import '../styles/VendorResponsive.css';
/* ---------- Icons ---------- */
const BackIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const MoreIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <circle cx="5" cy="12" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="19" cy="12" r="1.8" />
  </svg>
);

const CameraIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <circle cx="12" cy="13.5" r="3.5" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

const ChatIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M20 4H4a1 1 0 00-1 1v13l4-3h13a1 1 0 001-1V5a1 1 0 00-1-1z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M8 9h8M8 12h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const RefreshIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M20 12a8 8 0 01-14 5.3M4 12a8 8 0 0114-5.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M18 3v4h-4M6 21v-4h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 13l4 4L19 7" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const DocIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7 3h7l4 4v14H7V3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M10 12h5M10 16h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const ShieldIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

const HelpIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.2" />
    <path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="12" cy="17" r="1.2" fill="currentColor" />
  </svg>
);

const SunIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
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
    <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const BigCheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 13l4 4L19 7" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ---------- Data (API se aayega) ---------- */
// proof: customer ne jo payment document upload kiya ho (src khali ho to placeholder dikhega)
// isFinal: last milestone -> approval + OTP flow chalega (payment form nahi)
const milestoneList = [
  { id: 1, title: 'Advance', sub: 'Due on completion of current stage', percent: 50 },
  {
    id: 2,
    title: 'Material Delivery',
    sub: 'Due on completion of current stage',
    percent: 40,
    proof: [{ id: 1, src: '', name: 'receipt.pdf' }],
  },
  { id: 3, title: 'Installation Complete', sub: 'Due on completion of current stage', percent: 5 },
  { id: 4, title: 'Final approval', sub: 'Released after your OTP handover', percent: 5, isFinal: true },
];

// Approval modal: jo documents vendor ne share kiye
const sharedDocs = ['Solar Warranty', 'Installation Photos', 'Inverter Warranty', 'Other'];

// Approval modal: checklist
const approvalChecks = [
  { id: 1, title: 'Installation is complete', sub: 'All agreed work has been completed.' },
  { id: 2, title: 'Installation photos uploaded', sub: 'Photos clearly show the completed installation.' },
  { id: 3, title: 'Required documents shared', sub: 'Warranty and project documents are uploaded.' },
];

const OTP_LENGTH = 4;

// Completed project details (API se aayega)
const detailsDefault = {
  systemType: 'On-Grid Solar',
  projectId: 'REQ-1024',
  duration: '24 Days',
  completedOn: '14 Aug 2026',
  totalCost: 285000,
};

// Defect liability period (API se aayega)
const dlpDefault = {
  active: true,
  period: '1 Year',
  validUntil: '14 Aug 2027',
  daysRemaining: 365,
};

// src khali ho to placeholder dikhega
const photos = [{ id: 1, src: '' }, { id: 2, src: '' }, { id: 3, src: '' }];
const morePhotos = 4;

const customerDefault = { name: 'Akash Sangwan', since: 2018, avatar: '' };

const fmt = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/* ---------- Component ---------- */
export default function VendorProjectDetails({ project, onBack }) {
  const value = project.value || 270000;
  const customer = project.customer || customerDefault;

  // Completed project mein saare milestones done
  const [doneIds, setDoneIds] = useState(() =>
    project.status === 'completed' ? milestoneList.map((m) => m.id) : []
  );

  // Three dots dropdown
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Flow stage: null | 'payment' | 'approval' | 'otp'
  const [stage, setStage] = useState(null);
  // Success screen: null | 'milestone' | 'project'
  const [successType, setSuccessType] = useState(null);

  // Payment modal
  const [payMode, setPayMode] = useState('full'); // 'full' | 'partial'
  const [amount, setAmount] = useState('');
  const [files, setFiles] = useState([]);
  const fileInputRef = useRef(null);

  // Approval modal
  const [approvalFiles, setApprovalFiles] = useState([]);
  const approvalInputRef = useRef(null);

  // OTP modal
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(''));
  const [otpError, setOtpError] = useState('');
  const otpRefs = useRef([]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // OTP modal khulte hi pehle box pe focus
  useEffect(() => {
    if (stage === 'otp') {
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    }
  }, [stage]);

  const progress = milestoneList
    .filter((m) => doneIds.includes(m.id))
    .reduce((sum, m) => sum + m.percent, 0);
  const allDone = doneIds.length === milestoneList.length;
  const isCompleted = allDone; // sab milestones done = project completed
  const details = { ...detailsDefault, ...(project.details || {}) };
  const dlp = { ...dlpDefault, ...(project.dlp || {}) };

  // Jis milestone ko ab complete karna hai
  const nextMs = milestoneList.find((m) => !doneIds.includes(m.id));
  const nextAmount = nextMs ? (value * nextMs.percent) / 100 : 0;
  const hasProof = !!(nextMs && nextMs.proof && nextMs.proof.length);

  const received = payMode === 'full' ? nextAmount : Number(amount || 0);
  const balance = Math.max(nextAmount - received, 0);
  const canSubmit = hasProof || payMode === 'full' || Number(amount) > 0;

  const otpValue = otp.join('');
  const otpComplete = otpValue.length === OTP_LENGTH;

  /* ----- Reset helpers ----- */
  const resetPayment = () => {
    setPayMode('full');
    setAmount('');
    setFiles([]);
  };

  const resetOtp = () => {
    setOtp(Array(OTP_LENGTH).fill(''));
    setOtpError('');
  };

  const closeAll = () => {
    setStage(null);
    resetPayment();
    resetOtp();
    setApprovalFiles([]);
  };

  /* ----- Open flow ----- */
  const openModal = () => {
    if (!nextMs) return;
    resetPayment();
    resetOtp();
    setApprovalFiles([]);
    // Final approval -> approval confirm modal, baaki -> payment modal
    setStage(nextMs.isFinal ? 'approval' : 'payment');
  };

  /* ----- Payment step ----- */
  const handleFiles = (e) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    setFiles(Array.from(e.target.files).filter((f) => f.size <= maxSize));
  };

  const handleMarkCompleted = () => {
    if (!canSubmit) return;
    // TODO: yahan API call karein (project.id, nextMs.id, payMode, received, files)
    setStage(null);
    setSuccessType('milestone');
  };

  /* ----- Approval step ----- */
  const handleApprovalFiles = (e) => {
    const maxSize = 10 * 1024 * 1024;
    setApprovalFiles(Array.from(e.target.files).filter((f) => f.size <= maxSize));
  };

  const handleApprovalYes = () => {
    // TODO: API - submit for customer approval, customer ko OTP jayega (project.id, approvalFiles)
    resetOtp();
    setStage('otp');
  };

  /* ----- OTP step ----- */
  const handleOtpChange = (index, raw) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    setOtpError('');
    setOtp((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < OTP_LENGTH - 1) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) otpRefs.current[index - 1]?.focus();
    if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) otpRefs.current[index + 1]?.focus();
    if (e.key === 'Enter' && otpComplete) handleVerifyOtp();
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    const next = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((d, i) => (next[i] = d));
    setOtp(next);
    setOtpError('');
    otpRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleVerifyOtp = () => {
    if (!otpComplete) return;
    // TODO: API verify OTP (project.id, otpValue). Galat ho to: setOtpError('Incorrect OTP. Please try again.')
    setStage(null);
    setSuccessType('project');
  };

  /* ----- Success ----- */
  const handleGoBackToProject = () => {
    if (nextMs) setDoneIds((ids) => [...ids, nextMs.id]);
    setSuccessType(null);
    resetPayment();
    resetOtp();
    setApprovalFiles([]);
  };

  /* ----- Misc handlers ----- */
  const handleUploadPhoto = () => {
    // TODO: photo upload flow
  };
  const handleChat = () => {
    // TODO: customer ke saath chat kholein
  };
  const handleViewMore = () => {
    // TODO: saare documents / images kholein
  };
  const handleViewReceipt = () => {
    // TODO: payment receipt kholein
  };
  const handleViewProjectDetails = () => {
    setMenuOpen(false);
    // TODO: poori project details page kholein (project.id)
  };
  const handleReportProject = () => {
    setMenuOpen(false);
    // TODO: report project flow
  };
  const handleNeedHelp = () => {
    setMenuOpen(false);
    // TODO: Help & Support kholein
  };

  return (
    <>
      <div className="vpd">
        {/* Header */}
        <div className="vpd-head">
          <button type="button" className="vpd-back" onClick={onBack}>
            <BackIcon />
          </button>
          <div className="vpd-head-text">
            <h1 className="vpd-title">{isCompleted ? 'Project Completed' : project.title}</h1>
            <p className="vpd-sub">
              {project.siteName || 'Rooftop Solar'} •{' '}
              {isCompleted ? `ID: ${project.code || 'ZBE-99201'}` : project.duration || '12 Months'}
            </p>
          </div>

          {/* Three dots + dropdown */}
          <div className="vpd-menu-wrap" ref={menuRef}>
            <button type="button" className="vpd-more" onClick={() => setMenuOpen((o) => !o)}>
              <MoreIcon />
            </button>

            {menuOpen && (
              <div className="vpd-menu">
                <button type="button" className="vpd-menu-item" onClick={handleViewProjectDetails}>
                  <span className="vpd-menu-icon"><DocIcon /></span>
                  View Project Details
                </button>
                <div className="vpd-menu-divider" />
                <button type="button" className="vpd-menu-item" onClick={handleReportProject}>
                  <span className="vpd-menu-icon"><ShieldIcon /></span>
                  Report Project
                </button>
                <div className="vpd-menu-divider" />
                <button type="button" className="vpd-menu-item" onClick={handleNeedHelp}>
                  <span className="vpd-menu-icon"><HelpIcon /></span>
                  Need Help
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Project status */}
        <section className="vpd-card">
          <div className="vpd-card-head">
            <span className="vpd-label">PROJECT STATUS</span>
            {isCompleted ? (
              <span className="vpd-pill green">COMPLETED</span>
            ) : (
              <span className="vpd-pill amber">EST. COMPLETION: {project.estCompletion || '24 OCT'}</span>
            )}
          </div>

          <div className="vpd-status-row">
            <div className="vpd-percent-box">
              <b className="vpd-percent">{progress}%</b>
              <span>Completed</span>
            </div>
            <div className="vpd-bar">
              <div className="vpd-bar-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="vpd-btn-row">
            <button type="button" className="vpd-gray-btn" onClick={handleUploadPhoto}>
              <span className="vpd-btn-icon"><CameraIcon /></span> Upload Photo
            </button>
            <button type="button" className="vpd-gray-btn" onClick={handleChat}>
              <span className="vpd-btn-icon"><ChatIcon /></span> Chat
            </button>
          </div>
        </section>

        {/* More details (sirf completed project mein) */}
        {isCompleted && (
          <section className="vpd-card">
            <span className="vpd-label">MORE DETAILS</span>
            <ul className="vpd-detail-list">
              <li className="vpd-detail-row"><span>System Type</span><b>{details.systemType}</b></li>
              <li className="vpd-detail-row"><span>Project ID</span><b>{details.projectId}</b></li>
              <li className="vpd-detail-row"><span>Project Duration</span><b>{details.duration}</b></li>
              <li className="vpd-detail-row"><span>Completed On</span><b>{details.completedOn}</b></li>
              <li className="vpd-detail-row total">
                <span>Total Project Cost</span>
                <b className="vpd-detail-total">{fmt(details.totalCost)}</b>
              </li>
            </ul>
          </section>
        )}

        {/* Manage payments */}
        <section className="vpd-card">
          <div className="vpd-card-head">
            <span className="vpd-label">MANAGE PAYMENTS</span>
            <span className="vpd-pill green">PROJECT VALUE: {fmt(value)}</span>
          </div>

          <ul className="vpd-ms-list">
            {milestoneList.map((m) => {
              const done = doneIds.includes(m.id);
              const hasReceipt = done;
              return (
                <li key={m.id} className="vpd-ms">
                  <span className={`vpd-radio ${done ? 'done' : ''}`}>{done && <CheckIcon />}</span>
                  <div className="vpd-ms-info">
                    <b>{m.title}</b>
                    {hasReceipt ? (
                      <span>
                        12 Aug •{' '}
                        <button type="button" className="vpd-receipt-link" onClick={handleViewReceipt}>
                          Receipt available
                        </button>
                      </span>
                    ) : (
                      <span>{m.sub}</span>
                    )}
                  </div>
                  <div className="vpd-ms-amount">
                    <b>{fmt((value * m.percent) / 100)}</b>
                    <span>{m.percent}%</span>
                  </div>
                </li>
              );
            })}
          </ul>

          {!allDone && (
            <button type="button" className="vpd-primary-btn" onClick={openModal}>
              <span className="vpd-btn-icon left"><RefreshIcon /></span>
              Update Milestone Status
              <span className="vpd-btn-icon right"><ChevronRightIcon /></span>
            </button>
          )}
        </section>

        {/* Documents & images */}
        <section className="vpd-card">
          <span className="vpd-label">DOCUMENTS &amp; IMAGES</span>

          <div className="vpd-photos">
            {photos.map((p, i) =>
              p.src ? (
                <img key={p.id} className="vpd-photo" src={p.src} alt="Project" />
              ) : (
                <span key={p.id} className={`vpd-photo placeholder v${i % 3}`} />
              )
            )}
            {morePhotos > 0 && (
              <button type="button" className="vpd-photo more" onClick={handleViewMore}>
                <span className="vpd-more-icon"><DocIcon /></span>
                +{morePhotos} More
              </button>
            )}
          </div>

          <div className="vpd-divider" />

          <button type="button" className="vpd-gray-btn wide" onClick={handleUploadPhoto}>
            <span className="vpd-btn-icon"><CameraIcon /></span> Upload Photo
          </button>
        </section>

        {/* Defect liability period (sirf completed project mein) */}
        {isCompleted && (
          <section className="vpd-card">
            <span className="vpd-label">DEFECT LIABILITY PERIOD</span>
            <p className="vpd-dlp-text">
              Post-installation support for workmanship-related issues during the warranty period.
            </p>
            <div className="vpd-dlp-box">
              <div className="vpd-dlp-top">
                {dlp.active && <span className="vpd-dlp-badge">ACTIVE</span>}
                <span className="vpd-dlp-period">{dlp.period}</span>
              </div>
              <div className="vpd-dlp-bottom">
                <div className="vpd-dlp-col">
                  <span>Valid Until</span>
                  <b>{dlp.validUntil}</b>
                </div>
                <div className="vpd-dlp-col right">
                  <span>Days Remaining</span>
                  <b>{dlp.daysRemaining} days</b>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Customer */}
        <section className="vpd-card">
          <span className="vpd-label">MORE ABOUT CUSTOMER</span>

          <div className="vpd-customer">
            {customer.avatar ? (
              <img className="vpd-cust-avatar" src={customer.avatar} alt={customer.name} />
            ) : (
              <span className="vpd-cust-avatar">{customer.name.charAt(0)}</span>
            )}
            <div className="vpd-cust-info">
              <b>{customer.name}</b>
              <span>Member Since {customer.since}</span>
            </div>
          </div>

          <div className="vpd-divider" />

          <button type="button" className="vpd-outline-btn" onClick={handleViewProjectDetails}>
            View Project Details
          </button>
        </section>
      </div>

      {/* ============ Step 1: Update Status modal (payment) ============ */}
      {stage === 'payment' && (
        <div className="vpd-overlay" onClick={closeAll}>
          <div className="vpd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vpd-modal-head">
              <div>
                <h2 className="vpd-modal-title">Update Status</h2>
                <p className="vpd-modal-sub">{project.siteName || 'Rooftop Solar'} {project.kwp || '5kWp'}</p>
              </div>
              <button type="button" className="vpd-modal-close" onClick={closeAll}>
                <CloseIcon />
              </button>
            </div>

            <div className="vpd-modal-body">
              {/* Project overview */}
              <div className="vpd-box">
                <span className="vpd-box-label">PROJECT OVERVIEW</span>
                <div className="vpd-overview">
                  <span className="vpd-overview-icon"><SunIcon /></span>
                  <div className="vpd-overview-info">
                    <b>{project.title}</b>
                    <span>{project.meta || '5 kW • Residential • 12 Months'}</span>
                  </div>
                </div>
              </div>

              {hasProof ? (
                /* Customer ka payment proof dekhna */
                <div className="vpd-box">
                  <span className="vpd-box-label">PAYMENT DOCUMENTS &amp; IMAGES</span>
                  <div className="vpd-proofs">
                    {nextMs.proof.map((p) =>
                      p.src ? (
                        <img key={p.id} className="vpd-proof" src={p.src} alt={p.name} />
                      ) : (
                        <span key={p.id} className="vpd-proof placeholder">
                          <DocIcon />
                          {p.name}
                        </span>
                      )
                    )}
                  </div>
                  <div className="vpd-divider" />
                  <div className="vpd-help-bar">
                    <span className="vpd-help-icon"><HelpIcon /></span>
                    Didn’t receive payment?{' '}
                    <button type="button" className="vpd-help-link" onClick={handleNeedHelp}>
                      Need Help?
                    </button>
                  </div>
                </div>
              ) : (
                <div className="vpd-box-row">
                  {/* Payment details */}
                  <div className="vpd-box">
                    <span className="vpd-box-label">ADD PAYMENT DETAILS</span>
                    <div className="vpd-toggle">
                      <button
                        type="button"
                        className={payMode === 'full' ? 'active' : ''}
                        onClick={() => setPayMode('full')}
                      >
                        Full
                      </button>
                      <button
                        type="button"
                        className={payMode === 'partial' ? 'active' : ''}
                        onClick={() => setPayMode('partial')}
                      >
                        Partial
                      </button>
                    </div>
                    <div className="vpd-amount">
                      <span className="vpd-rupee">₹</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="Enter Received Amount"
                        value={payMode === 'full' ? String(Math.round(nextAmount)) : amount}
                        disabled={payMode === 'full'}
                        onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))}
                      />
                    </div>
                    <p className="vpd-balance">~BALANCE REMAINING: {fmt(balance)}</p>
                  </div>

                  {/* Upload */}
                  <div className="vpd-box">
                    <span className="vpd-box-label">PAYMENT DOCUMENTS &amp; IMAGES</span>
                    <button
                      type="button"
                      className="vpd-upload"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <span className="vpd-upload-icon"><UploadIcon /></span>
                      <span className="vpd-upload-title">Tap to upload</span>
                      <span className="vpd-upload-hint">Supports PDF, JPG, PNG up to 10MB</span>
                      {files.length > 0 && (
                        <span className="vpd-upload-files">{files.map((f) => f.name).join(', ')}</span>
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
                </div>
              )}

              <button
                type="button"
                className="vpd-primary-btn"
                disabled={!canSubmit}
                onClick={handleMarkCompleted}
              >
                Mark As Completed
                <span className="vpd-btn-icon"><ArrowRightIcon /></span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ Step 2: Ready to Submit for Approval (final milestone) ============ */}
      {stage === 'approval' && (
        <div className="vpd-overlay" onClick={closeAll}>
          <div className="vpd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vpd-modal-head">
              <div>
                <h2 className="vpd-modal-title">Ready to Submit for Approval?</h2>
                <p className="vpd-modal-sub">Please confirm the project is ready for customer inspection.</p>
              </div>
              <button type="button" className="vpd-modal-close" onClick={closeAll}>
                <CloseIcon />
              </button>
            </div>

            <div className="vpd-modal-body">
              {/* Checklist */}
              <div className="vpd-box">
                <span className="vpd-box-label">BEFORE YOU CONTINUE</span>
                <ul className="vpd-check-list">
                  {approvalChecks.map((c) => (
                    <li key={c.id} className="vpd-check-item">
                      <span className="vpd-check-circle"><CheckIcon /></span>
                      <div className="vpd-check-info">
                        <b>{c.title}</b>
                        <span>{c.sub}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Documents shared */}
              <div className="vpd-box">
                <span className="vpd-box-label">DOCUMENTS YOU SHARED</span>
                <div className="vpd-chips">
                  {sharedDocs.map((d) => (
                    <span key={d} className="vpd-chip">{d}</span>
                  ))}
                </div>
                {approvalFiles.length > 0 && (
                  <span className="vpd-upload-files left">{approvalFiles.map((f) => f.name).join(', ')}</span>
                )}
                <div className="vpd-divider" />
                <button
                  type="button"
                  className="vpd-soft-btn"
                  onClick={() => approvalInputRef.current?.click()}
                >
                  <span className="vpd-btn-icon"><UploadIcon /></span>
                  Upload Photo &amp; Documents
                </button>
                <input
                  ref={approvalInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  multiple
                  hidden
                  onChange={handleApprovalFiles}
                />
              </div>

              {/* Info */}
              <div className="vpd-box vpd-note">
                <b>CUSTOMER WILL BE ASKED TO INSPECT THE INSTALLATION.</b>
                <span>After approval, the project can proceed to final completion and payment.</span>
              </div>

              <div className="vpd-modal-actions">
                <button type="button" className="vpd-ghost-btn" onClick={closeAll}>
                  No
                </button>
                <button type="button" className="vpd-primary-btn" onClick={handleApprovalYes}>
                  Yes, Continue
                  <span className="vpd-btn-icon"><ArrowRightIcon /></span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============ Step 3: Enter Completion OTP ============ */}
      {stage === 'otp' && (
        <div className="vpd-overlay" onClick={closeAll}>
          <div className="vpd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vpd-modal-head">
              <div>
                <h2 className="vpd-modal-title">Enter Completion OTP</h2>
                <p className="vpd-modal-sub">
                  Ask the customer for the 4-digit OTP shared after they have reviewed and approved the project.
                </p>
              </div>
              <button type="button" className="vpd-modal-close" onClick={closeAll}>
                <CloseIcon />
              </button>
            </div>

            <div className="vpd-modal-body">
              <div className="vpd-otp" onPaste={handleOtpPaste}>
                {otp.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => (otpRefs.current[i] = el)}
                    className={`vpd-otp-box ${otpError ? 'error' : ''}`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={1}
                    placeholder="0"
                    value={digit}
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    onFocus={(e) => e.target.select()}
                  />
                ))}
              </div>
              {otpError && <p className="vpd-otp-error">{otpError}</p>}

              <button
                type="button"
                className="vpd-primary-btn"
                disabled={!otpComplete}
                onClick={handleVerifyOtp}
              >
                Verify &amp; Complete Project
                <span className="vpd-btn-icon"><ArrowRightIcon /></span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ Success screens ============ */}
      {successType && (
        <div className="vpd-success">
          <div className="vpd-success-ring">
            <div className="vpd-success-ring-inner">
              <BigCheckIcon />
            </div>
          </div>
          <h2 className="vpd-success-title">
            {successType === 'project' ? 'Project Completed!' : 'Milestone Updated Successfully'}
          </h2>
          {successType === 'project' && (
            <p className="vpd-success-text">
              The customer has approved the project and<br />
              the completion OTP has been verified successfully.
            </p>
          )}
          <button type="button" className="vpd-success-btn" onClick={handleGoBackToProject}>
            Go Back to Project
          </button>
        </div>
      )}
    </>
  );
}