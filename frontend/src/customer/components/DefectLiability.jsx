import React, { useState, useRef, useEffect } from 'react';
import '../styles/DefectLiability.css';
import '../styles/Disputes.css';
import '../styles/Responsive.css';  
import '../styles/CustomerTheme.css';   
import CustomDropdown from '../../components/CustomDropdown';

const sampleReason =
  'The installation was scheduled for 28 Sep but has not been completed. Vendor has not responded to follow-up messages.';

const initialRequests = [
  {
    id: 1,
    title: 'Solar Array - 10 kW',
    meta: '5 kW • Residential • Chandigarh',
    status: 'raised',
    dspId: 'DSP- 09397',
    filed: '14 Oct 2026',
    projectName: 'Solar Roof - 5kW',
    category: 'Rooftop Solar',
    vendor: 'Greentech Solutions',
    reason: 'Not Working Properly',
    description: sampleReason,
    evidence: [
      { name: 'invoice.pdf', size: '2.4 MB', type: 'file' },
      { name: 'site-photo.jpg', size: '1.8 MB', type: 'image' },
    ],
    timeline: [
      { title: 'Request Raised', note: '14 Oct 2026', state: 'done' },
      { title: 'Under Review', note: '16 Oct 2026', state: 'active' },
      { title: 'Request Resolved', note: 'Expected to be resolved by 22 Oct 2026', state: 'pending' },
    ],
  },
  {
    id: 2,
    title: 'Solar Panel Array - 50 kW',
    meta: '20 kW • Residential • California',
    status: 'raised',
    dspId: 'DSP- 09398',
    filed: '15 Oct 2026',
    projectName: 'Solar Panel Array - 50 kW',
    category: 'Rooftop Solar',
    vendor: 'Greentech Solutions',
    reason: 'Not Working Properly',
    description: sampleReason,
    evidence: [{ name: 'site-photo.jpg', size: '1.8 MB', type: 'image' }],
    timeline: [
      { title: 'Request Raised', note: '15 Oct 2026', state: 'done' },
      { title: 'Under Review', note: '17 Oct 2026', state: 'active' },
      { title: 'Request Resolved', note: 'Expected to be resolved by 24 Oct 2026', state: 'pending' },
    ],
  },
  {
    id: 3,
    title: 'Solar Rooftop - 5 kW',
    meta: '5 kW • Residential • Mumbai',
    status: 'closed',
    dspId: 'DSP- 09397',
    filed: '14 Oct 2026',
    projectName: 'Solar Roof - 5kW',
    category: 'Rooftop Solar',
    vendor: 'Greentech Solutions',
    reason: 'Not Working Properly',
    description: sampleReason,
    resolvedOn: '22 Oct 2026',
    resolution:
      'uis risus sapien, placerat eu maximus sed, gravida in mi. Nullam suscipit leo non enim imperdiet aliquam. Sed cursus, dui auctor tempus sagittis, ipsum leo sagittis velit, at fermentum velit orci in risus.',
    evidence: [
      { name: 'invoice.pdf', size: '2.4 MB', type: 'file' },
      { name: 'site-photo.jpg', size: '1.8 MB', type: 'image' },
    ],
    timeline: [
      { title: 'Request Raised', note: '14 Oct 2026', state: 'done' },
      { title: 'Under Review', note: '16 Oct 2026', state: 'done' },
      { title: 'Request Resolved', note: '22 Oct 2026', state: 'done' },
    ],
  },
];

// Step 1 mein dikhne wale projects (API se aayenge)
const eligibleProjects = [
  { id: 101, title: 'Solar Panel Array - 50 kW', meta: '20 kW • Residential • California' },
  { id: 102, title: 'Solar Panel Array - 50 kW', meta: '20 kW • Residential • California' },
  { id: 103, title: 'Solar Panel Array - 50 kW', meta: '20 kW • Residential • California' },
  { id: 104, title: 'Solar Panel Array - 50 kW', meta: '20 kW • Residential • California' },
];

const reasonOptions = [
  { value: 'Defective Panel', label: 'Defective Panel' },
  { value: 'Inverter Issue', label: 'Inverter Issue' },
  { value: 'Wiring Problem', label: 'Wiring Problem' },
  { value: 'Performance Drop', label: 'Performance Drop' },
  { value: 'Not Working Properly', label: 'Not Working Properly' },
  { value: 'Other', label: 'Other' },
];

const formatDate = (date) =>
  date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

const formatSize = (bytes) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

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

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7 7l10 10M17 7L7 17" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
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

const HourglassIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 2h12M6 22h12M7 2v4.5c0 1.2.6 2.3 1.6 3L12 12l-3.4 2.5c-1 .7-1.6 1.8-1.6 3V22M17 2v4.5c0 1.2-.6 2.3-1.6 3L12 12l3.4 2.5c1 .7 1.6 1.8 1.6 3V22" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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

/* ---------- Service Request Details ---------- */
function RequestDetails({ request, onBack }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const isClosed = request.status === 'closed';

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
          <h1 className="disputes-title details">Service Request Details</h1>
          <p className="disputes-subtitle">
            ID: {request.dspId} • Filed: {request.filed}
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
            <span className="details-value">{request.projectName}</span>
          </div>
          <div className="details-row">
            <span className="details-key">Category</span>
            <span className="details-value">{request.category}</span>
          </div>
          <div className="details-row">
            <span className="details-key">Vendor</span>
            <span className="details-value vendor">{request.vendor}</span>
          </div>
        </section>

        {/* Service Request Resolved (sirf closed) */}
        {isClosed && (
          <section className="details-card">
            <h2 className="details-card-title upper">SERVICE REQUEST RESOLVED</h2>
            <div className="resolved-box">
              <span className="resolved-label">Resolved on</span>
              <span className="resolved-date">{request.resolvedOn}</span>
            </div>
            <p className="resolved-text">{request.resolution}</p>
          </section>
        )}

        {/* Service Request Reason */}
        <section className="details-card">
          <h2 className="details-card-title upper">SERVICE REQUEST REASON</h2>
          <div className="reason-box">
            <h3 className="reason-title">{request.reason}</h3>
            <p className="reason-text">{request.description}</p>
          </div>
        </section>

        {/* Evidence */}
        {request.evidence.length > 0 && (
          <section className="details-card">
            <h2 className="details-card-title upper">EVIDENCE ATTACHED</h2>
            <div className="details-card-divider" />
            <div className="evidence-list">
              {request.evidence.map((file) => (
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
        )}

        {/* Timeline */}
        <section className="details-card">
          <h2 className="details-card-title upper">RESOLUTION TIMELINE</h2>
          <div className="timeline">
            {request.timeline.map((step) => (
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

/* ---------- Page ---------- */
export default function DefectLiability({ onBack }) {
  const [requests, setRequests] = useState(initialRequests);
  const [activeTab, setActiveTab] = useState('raised');
  const [selectedRequest, setSelectedRequest] = useState(null);

  // Modal flow: null | 1 | 2
  const [modalStep, setModalStep] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const fileInputRef = useRef(null);

  const raisedCount = requests.filter((r) => r.status === 'raised').length;
  const closedCount = requests.filter((r) => r.status === 'closed').length;
  const visible = requests.filter((r) => r.status === activeTab);

  const resetForm = () => {
    setSelectedProject(null);
    setReason('');
    setDescription('');
    setFiles([]);
  };

  const openModal = () => {
    resetForm();
    setModalStep(1);
  };

  const closeModal = () => {
    setModalStep(null);
    resetForm();
  };

  const handleSelectProject = (project) => {
    setSelectedProject(project);
    setModalStep(2);
  };

  const handleFiles = (e) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const valid = Array.from(e.target.files).filter((f) => f.size <= maxSize);
    setFiles(valid);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason || !description.trim()) return;
    // TODO: yahan API call karein (selectedProject, reason, description, files)
    setModalStep(null);
    setShowSuccess(true);
  };

  const handleGoBack = () => {
    if (selectedProject) {
      const today = formatDate(new Date());
      const newId = Date.now();
      setRequests((prev) => [
        {
          id: newId,
          title: selectedProject.title,
          meta: selectedProject.meta,
          status: 'raised',
          dspId: `DSP- ${String(newId).slice(-5)}`,
          filed: today,
          projectName: selectedProject.title,
          category: 'Rooftop Solar',
          vendor: 'Greentech Solutions',
          reason,
          description,
          evidence: files.map((f) => ({
            name: f.name,
            size: formatSize(f.size),
            type: f.type.startsWith('image') ? 'image' : 'file',
          })),
          timeline: [
            { title: 'Request Raised', note: today, state: 'done' },
            { title: 'Under Review', note: 'Pending', state: 'pending' },
            { title: 'Request Resolved', note: 'Will be updated soon', state: 'pending' },
          ],
        },
        ...prev,
      ]);
    }
    setShowSuccess(false);
    setActiveTab('raised');
    resetForm();
  };

  // Card par click -> details page
  if (selectedRequest) {
    return (
      <RequestDetails
        request={selectedRequest}
        onBack={() => setSelectedRequest(null)}
      />
    );
  }

  return (
    <>
      <div className="dlp-container">
        {/* Header */}
        <div className="dlp-header">
          <button className="dlp-back-btn" onClick={onBack} type="button">
            <BackIcon />
          </button>
          <h1 className="dlp-title">Defect Liability Period</h1>
          <button className="dlp-raise-btn" type="button" onClick={openModal}>
            <PlusIcon />
            Raise Service Request
          </button>
        </div>

        {/* Tabs */}
        <div className="dlp-tabs">
          <button
            type="button"
            className={`dlp-tab ${activeTab === 'raised' ? 'active' : ''}`}
            onClick={() => setActiveTab('raised')}
          >
            Request Raised ({raisedCount})
          </button>
          <button
            type="button"
            className={`dlp-tab ${activeTab === 'closed' ? 'active' : ''}`}
            onClick={() => setActiveTab('closed')}
          >
            Closed ({closedCount})
          </button>
        </div>

        {/* List */}
        <div className="dlp-list">
          {visible.map((r) => (
            <div
              key={r.id}
              className="dlp-card clickable"
              role="button"
              tabIndex={0}
              onClick={() => setSelectedRequest(r)}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedRequest(r)}
            >
              <div className="dlp-card-icon"><SunIcon /></div>
              <div className="dlp-card-info">
                <h3 className="dlp-card-title">{r.title}</h3>
                <p className="dlp-card-meta">{r.meta}</p>
              </div>
            </div>
          ))}
          {visible.length === 0 && <p className="dlp-empty">No requests found</p>}
        </div>
      </div>

      {/* Raise Service Request modal */}
      {modalStep && (
        <div className="dlp-overlay" onClick={closeModal}>
          <div className="dlp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dlp-modal-header">
              <div className="dlp-modal-heading">
                <h2 className="dlp-modal-title">Raise Service Request</h2>
                <span className="dlp-modal-step">STEP {modalStep}</span>
              </div>
              <button className="dlp-modal-close" type="button" onClick={closeModal}>
                <CloseIcon />
              </button>
            </div>

            {/* Step 1: project select */}
            {modalStep === 1 && (
              <div className="dlp-modal-body">
                {eligibleProjects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="dlp-project-option"
                    onClick={() => handleSelectProject(p)}
                  >
                    <div className="dlp-card-icon"><SunIcon /></div>
                    <div className="dlp-card-info">
                      <h3 className="dlp-card-title">{p.title}</h3>
                      <p className="dlp-card-meta">{p.meta}</p>
                    </div>
                    <span className="dlp-chevron"><ChevronRightIcon /></span>
                  </button>
                ))}
              </div>
            )}

            {/* Step 2: form */}
            {modalStep === 2 && (
              <form className="dlp-modal-body" onSubmit={handleSubmit}>
                <CustomDropdown
                  label="Report Reason"
                  placeholder="Select"
                  options={reasonOptions}
                  value={reason}
                  onChange={setReason}
                />

                <div className="dlp-field">
                  <label className="dlp-label" htmlFor="dlp-description">Description</label>
                  <textarea
                    id="dlp-description"
                    className="dlp-textarea"
                    placeholder="Explain us here..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="dlp-field">
                  <span className="dlp-label">Add Supportive Evidence</span>
                  <button
                    type="button"
                    className="dlp-upload"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <span className="dlp-upload-icon"><UploadIcon /></span>
                    <span className="dlp-upload-title">Tap to upload</span>
                    <span className="dlp-upload-hint">Supports PDF, JPG, PNG up to 10MB</span>
                    {files.length > 0 && (
                      <span className="dlp-upload-files">
                        {files.map((f) => f.name).join(', ')}
                      </span>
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
            )}
          </div>
        </div>
      )}

      {/* Success screen */}
      {showSuccess && (
        <div className="dlp-success">
          <div className="dlp-success-ring">
            <div className="dlp-success-ring-inner">
              <HourglassIcon />
            </div>
          </div>
          <h2 className="dlp-success-title">DLP Request Submitted Successfully</h2>
          <p className="dlp-success-text">
            Your DLP Request has been submitted to our support team. We’ll review your case
            and notify you once there is an update.
          </p>
          <button type="button" className="dlp-success-btn" onClick={handleGoBack}>
            Go Back
          </button>
        </div>
      )}
    </>
  );
}