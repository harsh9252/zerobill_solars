import React, { useState, useRef, useEffect } from 'react';
import '../styles/Disputes.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';
import {
  listMyIssues,
  getIssueDetail,
  createIssue,
  addIssueComment,
  reopenIssue,
  resolveIssue,
  getIssueFileUrl,
} from '../../api/issues';
import { listMyProjects } from '../../api/projects';
import { fetchAuthorizedFileUrl } from '../../api/client';

const DISPUTE_CATEGORIES = [
  'Delayed Installation',
  'Quality Issue',
  'Payment Issue',
  'Communication Issue',
  'Workmanship',
  'Other',
];

function mapIssueForUi(d) {
  const isClosed = d.uiStatus === 'closed' || ['resolved', 'closed'].includes(d.status);
  return {
    ...d,
    title: d.title || d.projectName || d.category || 'Dispute',
    issue: d.issue || d.category,
    filed: d.filed || (d.createdAt ? new Date(d.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : ''),
    ref: d.projectCode || d.issueCode || `#${d.id}`,
    dspId: d.dspId || d.issueCode || `DSP-${String(d.id).padStart(5, '0')}`,
    status: isClosed ? 'closed' : 'open',
    rawStatus: d.status,
    icon: d.propertyType === 'industrial' || d.propertyType === 'commercial' ? 'sun' : 'panel',
    projectName: d.projectName || 'General Issue',
    category: d.category || 'General',
    vendor: d.vendorName || d.vendor?.companyName || '—',
    evidence: d.evidence || d.attachments || [],
    comments: d.comments || [],
    timeline: d.timeline || [],
  };
}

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
function DisputeDetails({ dispute: initialDispute, onBack, onUpdated }) {
  const [dispute, setDispute] = useState(initialDispute);
  const [menuOpen, setMenuOpen] = useState(false);
  const [commentBody, setCommentBody] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const menuRef = useRef(null);
  const isClosed = dispute.status === 'closed';

  useEffect(() => {
    setDispute(initialDispute);
    if (!initialDispute?.id) return;
    getIssueDetail(initialDispute.id)
      .then((fresh) => {
        if (fresh) setDispute(mapIssueForUi(fresh));
      })
      .catch(() => {});
  }, [initialDispute?.id]);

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

  const handleResolve = async () => {
    setMenuOpen(false);
    if (actionBusy) return;
    try {
      setActionBusy(true);
      setActionError('');
      const updated = await resolveIssue(dispute.id, 'Marked resolved by customer');
      const mapped = mapIssueForUi(updated);
      setDispute(mapped);
      onUpdated?.(mapped);
    } catch (err) {
      setActionError(err.message || 'Failed to resolve dispute');
    } finally {
      setActionBusy(false);
    }
  };

  const handleReopen = async () => {
    setMenuOpen(false);
    if (actionBusy) return;
    try {
      setActionBusy(true);
      setActionError('');
      const updated = await reopenIssue(dispute.id, 'Customer reopened issue');
      const mapped = mapIssueForUi(updated);
      setDispute(mapped);
      onUpdated?.(mapped);
    } catch (err) {
      setActionError(err.message || 'Failed to reopen issue');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentBody.trim() || sendingComment) return;
    try {
      setSendingComment(true);
      setActionError('');
      await addIssueComment(dispute.id, commentBody.trim());
      setCommentBody('');
      const fresh = await getIssueDetail(dispute.id);
      if (fresh) {
        const mapped = mapIssueForUi(fresh);
        setDispute(mapped);
        onUpdated?.(mapped);
      }
    } catch (err) {
      setActionError(err.message || 'Failed to post comment');
    } finally {
      setSendingComment(false);
    }
  };

  const handleNeedHelp = () => {
    setMenuOpen(false);
  };

  const openEvidence = async (file) => {
    if (!file?.filePath) return;
    try {
      const url = await fetchAuthorizedFileUrl(getIssueFileUrl(file.filePath));
      window.open(url, '_blank', 'noopener');
    } catch {
      // Ignore unauthorized file open error
    }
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
            ID: {dispute.dspId} • Filed: {dispute.filed}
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
              {!isClosed ? (
                <>
                  <button type="button" className="disputes-menu-item" onClick={handleResolve} disabled={actionBusy}>
                    <span className="disputes-menu-icon"><ResolveIcon /></span>
                    Resolve Dispute
                  </button>
                  <div className="disputes-menu-divider" />
                </>
              ) : (
                <>
                  <button type="button" className="disputes-menu-item" onClick={handleReopen} disabled={actionBusy}>
                    <span className="disputes-menu-icon"><ResolveIcon /></span>
                    Reopen Issue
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

      {actionError && (
        <div style={{ margin: '10px 20px', padding: '10px 12px', borderRadius: '8px', background: '#FEE2E2', color: '#B91C1C', fontSize: '13px' }}>
          {actionError}
        </div>
      )}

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
          <div className="details-row">
            <span className="details-key">Status</span>
            <span className="details-value">{String(dispute.rawStatus || dispute.status || 'open').replace(/_/g, ' ').toUpperCase()}</span>
          </div>
        </section>

        {/* Dispute Resolved (sirf closed) */}
        {isClosed && (
          <section className="details-card">
            <h2 className="details-card-title upper">DISPUTE RESOLVED</h2>
            <div className="resolved-box">
              <span className="resolved-label">Resolved on</span>
              <span className="resolved-date">{dispute.resolvedOn || '—'}</span>
            </div>
            {dispute.resolution && <p className="resolved-text">{dispute.resolution}</p>}
            <button
              type="button"
              disabled={actionBusy}
              onClick={handleReopen}
              style={{
                marginTop: '10px',
                padding: '8px 14px',
                borderRadius: '8px',
                border: '1px solid #007E3E',
                background: '#fff',
                color: '#007E3E',
                fontWeight: '600',
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              {actionBusy ? 'Reopening...' : 'Reopen Issue'}
            </button>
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
            {(dispute.evidence || []).length === 0 ? (
              <p style={{ color: '#6b7280', fontSize: '13px', margin: '4px 0' }}>No attachments added.</p>
            ) : (
              dispute.evidence.map((file, idx) => (
                <div
                  key={file.id || file.name || idx}
                  className="evidence-item"
                  onClick={() => openEvidence(file)}
                  style={{ cursor: file.filePath ? 'pointer' : 'default' }}
                >
                  <span className="evidence-icon">
                    {file.type === 'image' ? <ImageIcon /> : <ClipIcon />}
                  </span>
                  <div className="evidence-info">
                    <span className="evidence-name">{file.name}</span>
                    <span className="evidence-size">{file.size}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Comments & Mediation Thread */}
        <section className="details-card">
          <h2 className="details-card-title upper">DISCUSSION &amp; UPDATES</h2>
          <div className="details-card-divider" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '12px' }}>
            {(dispute.comments || []).map((c) => (
              <div
                key={c.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: c.isMediation ? '#ECFDF5' : c.kind === 'status_change' ? '#F3F4F6' : '#FAFAFA',
                  border: c.isMediation ? '1px solid #A7F3D0' : '1px solid #E5E7EB',
                  fontSize: '13px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '12px', color: '#4B5563' }}>
                  <strong>
                    {c.authorName || 'System'}
                    {c.isMediation ? ' • ZBE Mediation' : c.authorRole ? ` (${c.authorRole})` : ''}
                  </strong>
                  <span>{c.createdAt ? new Date(c.createdAt).toLocaleString() : ''}</span>
                </div>
                <div style={{ color: '#111827' }}>{c.body}</div>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              placeholder="Write a reply or update..."
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
            />
            <button
              type="submit"
              disabled={!commentBody.trim() || sendingComment}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: 'none',
                background: '#007E3E',
                color: '#fff',
                fontWeight: '600',
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              {sendingComment ? 'Sending...' : 'Send'}
            </button>
          </form>
        </section>

        {/* Timeline */}
        <section className="details-card">
          <h2 className="details-card-title upper">RESOLUTION TIMELINE</h2>
          <div className="timeline">
            {(dispute.timeline || []).map((step) => (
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
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [raiseModalOpen, setRaiseModalOpen] = useState(false);
  const [projectsList, setProjectsList] = useState([]);
  const [projectCode, setProjectCode] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadIssues = async () => {
    try {
      setLoading(true);
      const res = await listMyIssues({ limit: 50 });
      setIssues((res?.items || []).map(mapIssueForUi));
    } catch {
      setIssues([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIssues();
    listMyProjects()
      .then((res) => setProjectsList(res?.projects || res?.items || []))
      .catch(() => {});
  }, []);

  const handleRaiseSubmit = async (e) => {
    e.preventDefault();
    if (!category || !description.trim() || submitting) {
      setFormError('Please select a category and enter a description.');
      return;
    }
    try {
      setSubmitting(true);
      setFormError('');
      await createIssue({
        projectCode: projectCode || undefined,
        category,
        description: description.trim(),
        attachments,
      });
      setRaiseModalOpen(false);
      setProjectCode('');
      setCategory('');
      setDescription('');
      setAttachments([]);
      await loadIssues();
      setActiveTab('open');
    } catch (err) {
      setFormError(err.message || 'Failed to raise issue');
    } finally {
      setSubmitting(false);
    }
  };

  if (selected) {
    return (
      <DisputeDetails
        dispute={selected}
        onBack={() => {
          setSelected(null);
          loadIssues();
        }}
        onUpdated={(updated) => {
          setSelected(updated);
          setIssues((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
        }}
      />
    );
  }

  const openCount = issues.filter((d) => d.status === 'open').length;
  const closedCount = issues.filter((d) => d.status === 'closed').length;
  const visible = issues.filter((d) => d.status === activeTab);

  return (
    <div className="disputes-container">
      {/* Header */}
      <div className="disputes-header">
        <button className="disputes-back-btn" onClick={onBack} type="button">
          <BackIcon />
        </button>
        <h1 className="disputes-title">All Disputes</h1>
        <button
          type="button"
          onClick={() => {
            setFormError('');
            setRaiseModalOpen(true);
          }}
          style={{
            padding: '6px 12px',
            borderRadius: '8px',
            border: 'none',
            background: '#007E3E',
            color: '#fff',
            fontSize: '12px',
            fontWeight: '600',
            cursor: 'pointer',
            marginLeft: 'auto',
          }}
        >
          + Raise Issue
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
        {loading && <p className="disputes-empty">Loading disputes...</p>}
        {!loading && visible.map((d) => (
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

        {!loading && visible.length === 0 && <p className="disputes-empty">No disputes found</p>}
      </div>

      {/* Raise Issue Modal */}
      {raiseModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
          onClick={() => setRaiseModalOpen(false)}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '14px',
              maxWidth: '460px',
              width: '100%',
              padding: '20px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '18px' }}>Raise Issue / Dispute</h2>
              <button type="button" onClick={() => setRaiseModalOpen(false)} style={{ border: 'none', background: 'none', fontSize: '20px', cursor: 'pointer' }}>×</button>
            </div>
            <form onSubmit={handleRaiseSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Project (Optional)</label>
                <select
                  value={projectCode}
                  onChange={(e) => setProjectCode(e.target.value)}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                >
                  <option value="">General / Not linked to a project</option>
                  {projectsList.map((p) => (
                    <option key={p.id || p.projectCode} value={p.projectCode}>
                      {p.title} ({p.projectCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  required
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db' }}
                >
                  <option value="">Select category</option>
                  {DISPUTE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Description</label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your issue in detail..."
                  required
                  style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db', boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>Attachments (up to 5)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  multiple
                  onChange={(e) => setAttachments(Array.from(e.target.files || []).slice(0, 5))}
                />
              </div>
              {formError && <div style={{ color: '#DC2626', fontSize: '13px' }}>{formError}</div>}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
                <button type="button" onClick={() => setRaiseModalOpen(false)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #d1d5db', background: '#fff', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={submitting} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#007E3E', color: '#fff', fontWeight: '600', cursor: 'pointer' }}>
                  {submitting ? 'Submitting...' : 'Submit Issue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}