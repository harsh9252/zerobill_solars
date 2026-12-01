import React, { useState, useRef, useEffect } from 'react';
import '../styles/Disputes.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';   
const disputesData = [
  {
    id: 1,
    title: 'Solar Roof',
    issue: 'Delayed Installation',
    filed: '14 Oct 2026',
    ref: 'ZBE-98201',
    dspId: 'DSP- 09397',
    status: 'open',
    icon: 'panel',
    projectName: 'Solar Roof - 5kW',
    category: 'Rooftop Solar',
    vendor: 'Greentech Solutions',
    description:
      'The installation was scheduled for 28 Sep but has not been completed. Vendor has not responded to follow-up messages.',
    evidence: [
      { name: 'invoice.pdf', size: '2.4 MB', type: 'file' },
      { name: 'site-photo.jpg', size: '1.8 MB', type: 'image' },
    ],
    timeline: [
      { title: 'Dispute Filled', note: '14 Oct 2026', state: 'done' },
      { title: 'Under Review', note: '16 Oct 2026', state: 'active' },
      { title: 'Dispute Resolved', note: 'Expected to be resolved by 22 Oct 2026', state: 'pending' },
    ],
  },
  {
    id: 2,
    title: 'Solar Wind Turbine',
    issue: 'Quality Issue',
    filed: '08 Oct 2026',
    ref: 'ZBE-98201',
    dspId: 'DSP- 09312',
    status: 'open',
    icon: 'sun',
    projectName: 'Solar Wind Turbine - 3kW',
    category: 'Wind Energy',
    vendor: 'Greentech Solutions',
    description:
      'The turbine blades show visible damage within a week of installation and the output is lower than promised.',
    evidence: [{ name: 'turbine-photo.jpg', size: '2.1 MB', type: 'image' }],
    timeline: [
      { title: 'Dispute Filled', note: '08 Oct 2026', state: 'done' },
      { title: 'Under Review', note: '10 Oct 2026', state: 'active' },
      { title: 'Dispute Resolved', note: 'Expected to be resolved by 18 Oct 2026', state: 'pending' },
    ],
  },
  {
    id: 3,
    title: 'Solar Roof',
    issue: 'Delayed Installation',
    filed: '14 Oct 2026',
    ref: 'ZBE-98201',
    dspId: 'DSP- 09397',
    status: 'closed',
    icon: 'panel',
    projectName: 'Solar Roof - 5kW',
    category: 'Rooftop Solar',
    vendor: 'Greentech Solutions',
    description:
      'The installation was scheduled for 28 Sep but has not been completed. Vendor has not responded to follow-up messages.',
    resolvedOn: '22 Oct 2026',
    resolution:
      'The installation was scheduled for 28 Sep but has not been completed. Vendor has not responded to follow-up messages.',
    evidence: [
      { name: 'invoice.pdf', size: '2.4 MB', type: 'file' },
      { name: 'site-photo.jpg', size: '1.8 MB', type: 'image' },
    ],
    timeline: [
      { title: 'Dispute Filled', note: '14 Oct 2026', state: 'done' },
      { title: 'Under Review', note: '16 Oct 2026', state: 'done' },
      { title: 'Dispute Resolved', note: '22 Oct 2026', state: 'done' },
    ],
  },
];

/* ---------- Icons ---------- */
const PanelIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="6" width="14" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
    <path d="M20 10v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M11 8.5l-2.5 3.5h3L9.5 15.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SunIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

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

const ClipIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ImageIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="2" />
    <circle cx="9" cy="9" r="1.8" fill="currentColor" />
    <path d="M21 16l-5-5-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 13l4 4L19 7" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ResolveIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const HelpIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.2" />
    <path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="12" cy="17" r="1.2" fill="currentColor" />
  </svg>
);

/* ---------- Dispute Details ---------- */
function DisputeDetails({ dispute, onBack }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const isClosed = dispute.status === 'closed';

  // Bahar click karne par dropdown band
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleResolve = () => {
    setMenuOpen(false);
    // TODO: dispute resolve karne ki API call
  };

  const handleNeedHelp = () => {
    setMenuOpen(false);
    // TODO: Help & Support page kholein
  };

  return (
    <div className="disputes-container">
      {/* Header */}
      <div className="disputes-header">
        <button className="disputes-back-btn" onClick={onBack} type="button">
          <BackIcon />
        </button>
        <div className="disputes-header-text">
          <h1 className="disputes-title details">Dispute Details</h1>
          <p className="disputes-subtitle">
            ID: {dispute.dspId} • Filled: {dispute.filed}
          </p>
        </div>

        {/* Three dots + dropdown */}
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
              {/* Resolve sirf open dispute mein */}
              {!isClosed && (
                <>
                  <button type="button" className="disputes-menu-item" onClick={handleResolve}>
                    <span className="disputes-menu-icon"><ResolveIcon /></span>
                    Resolve Dispute
                  </button>
                  <div className="disputes-menu-divider" />
                </>
              )}
              <button type="button" className="disputes-menu-item" onClick={handleNeedHelp}>
                <span className="disputes-menu-icon"><HelpIcon /></span>
                Need Help
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="details-body">
        {/* Project Information */}
        <section className="details-card">
          <h2 className="details-card-title">Project Information</h2>
          <div className="details-card-divider" />
          <div className="details-row">
            <span className="details-key">Project Name</span>
            <span className="details-value">{dispute.projectName}</span>
          </div>
          <div className="details-row">
            <span className="details-key">Category</span>
            <span className="details-value">{dispute.category}</span>
          </div>
          <div className="details-row">
            <span className="details-key">Vendor</span>
            <span className="details-value vendor">{dispute.vendor}</span>
          </div>
        </section>

        {/* Dispute Resolved (sirf closed) */}
        {isClosed && (
          <section className="details-card">
            <h2 className="details-card-title upper">DISPUTE RESOLVED</h2>
            <div className="resolved-box">
              <span className="resolved-label">Resolved on</span>
              <span className="resolved-date">{dispute.resolvedOn}</span>
            </div>
            <p className="resolved-text">{dispute.resolution}</p>
          </section>
        )}

        {/* Dispute Reason */}
        <section className="details-card">
          <h2 className="details-card-title upper">DISPUTE REASON</h2>
          <div className="reason-box">
            <h3 className={`reason-title ${dispute.status}`}>{dispute.issue}</h3>
            <p className="reason-text">{dispute.description}</p>
          </div>
        </section>

        {/* Evidence */}
        <section className="details-card">
          <h2 className="details-card-title upper">EVIDENCE ATTACHED</h2>
          <div className="details-card-divider" />
          <div className="evidence-list">
            {dispute.evidence.map((file) => (
              <div key={file.name} className="evidence-item">
                <span className="evidence-icon">
                  {file.type === 'image' ? <ImageIcon /> : <ClipIcon />}
                </span>
                <div className="evidence-info">
                  <span className="evidence-name">{file.name}</span>
                  <span className="evidence-size">{file.size}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Timeline */}
        <section className="details-card">
          <h2 className="details-card-title upper">RESOLUTION TIMELINE</h2>
          <div className="timeline">
            {dispute.timeline.map((step) => (
              <div key={step.title} className="timeline-step">
                <span className={`timeline-dot ${step.state}`}>
                  {step.state === 'done' && <CheckIcon />}
                  {step.state === 'active' && <span className="timeline-dot-inner" />}
                </span>
                <div className="timeline-info">
                  <span className="timeline-title">{step.title}</span>
                  <span className="timeline-note">{step.note}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ---------- Disputes List ---------- */
export default function Disputes({ onBack }) {
  const [activeTab, setActiveTab] = useState('open');
  const [selected, setSelected] = useState(null);

  if (selected) {
    return <DisputeDetails dispute={selected} onBack={() => setSelected(null)} />;
  }

  const openCount = disputesData.filter((d) => d.status === 'open').length;
  const closedCount = disputesData.filter((d) => d.status === 'closed').length;
  const visible = disputesData.filter((d) => d.status === activeTab);

  return (
    <div className="disputes-container">
      {/* Header */}
      <div className="disputes-header">
        <button className="disputes-back-btn" onClick={onBack} type="button">
          <BackIcon />
        </button>
        <h1 className="disputes-title">All Disputes</h1>
        <button className="disputes-more-btn" type="button">
          <MoreIcon />
        </button>
      </div>

      {/* Tabs */}
      <div className="disputes-tabs">
        <button
          type="button"
          className={`disputes-tab ${activeTab === 'open' ? 'active' : ''}`}
          onClick={() => setActiveTab('open')}
        >
          Open ({openCount})
        </button>
        <button
          type="button"
          className={`disputes-tab ${activeTab === 'closed' ? 'active' : ''}`}
          onClick={() => setActiveTab('closed')}
        >
          Close ({closedCount})
        </button>
      </div>

      {/* List */}
      <div className="disputes-list">
        {visible.map((d) => (
          <div
            key={d.id}
            className={`dispute-card ${d.status}`}
            role="button"
            tabIndex={0}
            onClick={() => setSelected(d)}
            onKeyDown={(e) => e.key === 'Enter' && setSelected(d)}
          >
            <div className="dispute-icon">
              {d.icon === 'panel' ? <PanelIcon /> : <SunIcon />}
            </div>
            <div className="dispute-info">
              <h3 className="dispute-name">{d.title}</h3>
              <p className="dispute-meta">
                {d.issue} • Filed: {d.filed} • ID: {d.ref}
              </p>
            </div>
          </div>
        ))}

        {visible.length === 0 && <p className="disputes-empty">No disputes found</p>}
      </div>
    </div>
  );
}