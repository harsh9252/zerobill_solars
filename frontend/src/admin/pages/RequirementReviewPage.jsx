import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';

const PROPERTY_TYPE_OPTIONS = [
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'industrial', label: 'Industrial' },
];
import { AuthImage, AuthFrame } from '../../components/AuthImage.jsx';
import {
  getAdminRequirementById,
  modifyAdminRequirement,
  addAdminRequirementNote,
  requestRequirementChanges,
  estimateRequirementCapacity,
  startReviewRequirement,
  approveRequirement,
  rejectRequirement,
  updateRequirementDeadline,
  cancelAdminRequirement,
} from '../../api/admin.js';
import { getRequirementFileUrl } from '../../api/customer.js';
import { fetchAuthorizedFileUrl } from '../../api/client.js';
import { INDIA_STATES, getCitiesForState } from '../../data/indiaLocations.js';
import '../styles/AdminPage.css';


/* ---------- Small presentational helpers ---------- */
const iconBase = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

const ChevronLeft = () => (
  <svg {...iconBase}>
    <path d="m15 6-6 6 6 6" />
  </svg>
);

const CloseIcon = () => (
  <svg {...iconBase}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

const FileIcon = () => (
  <svg {...iconBase} width={20} height={20}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
    <path d="M14 3v5h5" />
  </svg>
);

const CheckIcon = () => (
  <svg {...iconBase} width={14} height={14} strokeWidth={2.4}>
    <path d="m5 12 4.5 4.5L19 7" />
  </svg>
);

const initialsOf = (name) =>
  (name || 'C')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

const STAGES = [
  { key: 'submitted', label: 'Submitted' },
  { key: 'under_review', label: 'Under review' },
  { key: 'open_for_bidding', label: 'Open for bidding' },
  { key: 'bidding', label: 'Bidding' },
  { key: 'finalized', label: 'Finalized' },
];

const STAGE_INDEX = {
  submitted: 0,
  awaiting_estimation: 0,
  under_review: 1,
  needs_changes: 1,
  approved: 2,
  open_for_bidding: 2,
  bidding: 3,
  finalized: 4,
};

function Field({ label, children }) {
  return (
    <div className="admin-dl__item">
      <dt className="admin-dl__label">{label}</dt>
      <dd className="admin-dl__value">{children}</dd>
    </div>
  );
}


export default function RequirementReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const [previewDoc, setPreviewDoc] = useState(null);
  const [actionModal, setActionModal] = useState(null); // { type: 'approve'|'changes'|'reject'|'cancel'|'deadline'|'modify' }
  const [actionText, setActionText] = useState('');
  const [biddingDays, setBiddingDays] = useState('7');
  const [deadlineDate, setDeadlineDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [tab, setTab] = useState('overview');

  // Path B estimation form
  const [estKw, setEstKw] = useState('');
  const [estBill, setEstBill] = useState('');
  const [estUnits, setEstUnits] = useState('');
  const [estRemarks, setEstRemarks] = useState('');
  const [savingEstimate, setSavingEstimate] = useState(false);

  // Discussion / internal note form
  const [noteText, setNoteText] = useState('');
  const [noteInternal, setNoteInternal] = useState(true);
  const [savingNote, setSavingNote] = useState(false);

  // Modify requirement modal state
  const [modifyForm, setModifyForm] = useState({
    title: '',
    propertyType: 'residential',
    capacityKw: '',
    state: '',
    city: '',
    locationText: '',
    pincode: '',
    timeline: '',
    systemType: '',
    notes: '',
  });

  const loadRequirement = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminRequirementById(id);
      setDetail(data);
      if (data?.estimation) {
        setEstKw(data.estimation.recommendedKw != null ? String(data.estimation.recommendedKw) : '');
        setEstBill(data.estimation.avgMonthlyBill != null ? String(data.estimation.avgMonthlyBill) : '');
        setEstUnits(data.estimation.avgMonthlyUnits != null ? String(data.estimation.avgMonthlyUnits) : '');
        setEstRemarks(data.estimation.recommendationNote || '');
      }
      if (data) {
        setModifyForm({
          title: data.title || '',
          propertyType: data.propertyType || 'residential',
          capacityKw: data.capacityKw != null ? String(data.capacityKw) : '',
          state: data.state || '',
          city: data.city || '',
          locationText: data.locationText || '',
          pincode: data.pincode || '',
          timeline: data.timeline || '',
          systemType: data.systemType || '',
          notes: typeof data.notes === 'string' ? data.notes : '',
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to load requirement details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadRequirement();
  }, [loadRequirement]);

  const isImageFile = (file) =>
    file?.mimeType?.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file?.filePath || '');

  const openModal = (type) => {
    setActionText('');
    if (type === 'deadline' && detail?.biddingDeadline) {
      const dt = new Date(detail.biddingDeadline);
      if (!Number.isNaN(dt.getTime())) {
        setDeadlineDate(dt.toISOString().slice(0, 16));
      }
    }
    setActionModal({ type });
  };

  const handleStartReview = async () => {
    try {
      setSubmitting(true);
      await startReviewRequirement(id);
      setToast({ type: 'success', message: 'Requirement is now under review' });
      await loadRequirement();
    } catch (err) {
      setToast({ type: 'error', message: err.message || 'Failed to start review' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    if (!actionModal) return;

    try {
      setSubmitting(true);
      const { type } = actionModal;

      if (type === 'approve') {
        const res = await approveRequirement(id, biddingDays ? Number(biddingDays) : undefined);
        setToast({
          message: `Approved and published to ${res?.eligibleVendorsCount ?? 0} eligible vendor(s).`,
          type: 'success',
        });
      } else if (type === 'changes') {
        if (!actionText.trim()) {
          setToast({ message: 'Please enter a message for the customer.', type: 'error' });
          setSubmitting(false);
          return;
        }
        await requestRequirementChanges(id, actionText.trim());
        setToast({ message: 'Changes requested from customer.', type: 'success' });
      } else if (type === 'reject') {
        if (!actionText.trim()) {
          setToast({ message: 'Rejection reason is required.', type: 'error' });
          setSubmitting(false);
          return;
        }
        await rejectRequirement(id, actionText.trim());
        setToast({ message: 'Requirement rejected.', type: 'success' });
      } else if (type === 'cancel') {
        await cancelAdminRequirement(id, actionText.trim());
        setToast({ message: 'Requirement cancelled.', type: 'success' });
      } else if (type === 'deadline') {
        const payload = deadlineDate
          ? { biddingDeadline: new Date(deadlineDate).toISOString() }
          : { biddingDays: Number(biddingDays) };
        await updateRequirementDeadline(id, payload);
        setToast({ message: 'Bidding deadline updated.', type: 'success' });
      } else if (type === 'modify') {
        await modifyAdminRequirement(id, {
          title: modifyForm.title.trim(),
          propertyType: modifyForm.propertyType,
          capacityKw: modifyForm.capacityKw ? Number(modifyForm.capacityKw) : undefined,
          state: modifyForm.state,
          city: modifyForm.city,
          locationText: modifyForm.locationText,
          pincode: modifyForm.pincode || undefined,
          timeline: modifyForm.timeline || undefined,
          systemType: modifyForm.systemType || undefined,
          notes: modifyForm.notes || undefined,
        });
        setToast({ message: 'Requirement updated.', type: 'success' });
      }

      setActionModal(null);
      await loadRequirement();
    } catch (err) {
      setToast({ message: err.message || 'Action failed', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEstimateSubmit = async (e) => {
    e.preventDefault();
    if (!estKw || Number(estKw) <= 0) {
      setToast({ message: 'Enter a positive capacity in kW.', type: 'error' });
      return;
    }
    try {
      setSavingEstimate(true);
      await estimateRequirementCapacity(id, {
        capacityKw: Number(estKw),
        avgMonthlyBill: estBill ? Number(estBill) : undefined,
        avgMonthlyUnits: estUnits ? Number(estUnits) : undefined,
        remarks: estRemarks.trim() || undefined,
      });
      setToast({ message: 'Path B capacity estimate saved.', type: 'success' });
      await loadRequirement();
    } catch (err) {
      setToast({ message: err.message || 'Failed to save estimate', type: 'error' });
    } finally {
      setSavingEstimate(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    try {
      setSavingNote(true);
      await addAdminRequirementNote(id, {
        note: noteText.trim(),
        isInternal: noteInternal,
      });
      setNoteText('');
      setToast({ message: 'Note added.', type: 'success' });
      await loadRequirement();
    } catch (err) {
      setToast({ message: err.message || 'Failed to add note', type: 'error' });
    } finally {
      setSavingNote(false);
    }
  };

  const renderFileGrid = (files = [], emptyLabel) => {
    if (files.length === 0) {
      return <p className="admin-muted">{emptyLabel}</p>;
    }
    return (
      <div className="admin-files">
        {files.map((file) => {
          const url = getRequirementFileUrl(file.filePath);
          return (
            <div key={file.id} className="admin-file">
              {isImageFile(file) ? (
                <AuthImage
                  src={url}
                  alt={file.originalName || file.fileKind}
                  onClick={() => setPreviewDoc({ ...file, url })}
                  style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '8px', cursor: 'pointer' }}
                />
              ) : (
                <div className="admin-file__doc">
                  <FileIcon />
                  <span>{file.originalName || 'Document'}</span>
                </div>
              )}

              <div className="admin-file__name">
                {file.originalName || file.filePath}
                {file.sizeBytes ? ` (${Math.max(1, Math.round(file.sizeBytes / 1024))} KB)` : ''}
              </div>

              <div className="admin-file__actions">
                <button
                  type="button"
                  className="admin-btn-secondary admin-btn-sm"
                  onClick={() => setPreviewDoc({ ...file, url })}
                >
                  Preview
                </button>
                <button
                  type="button"
                  className="admin-btn-secondary admin-btn-sm"
                  onClick={async () => {
                    try {
                      const blobUrl = await fetchAuthorizedFileUrl(url);
                      window.open(blobUrl, '_blank', 'noopener,noreferrer');
                    } catch (err) {
                      setToast({ message: err.message || 'Unable to open file', type: 'error' });
                    }
                  }}
                >
                  Open Tab
                </button>
                <button
                  type="button"
                  className="admin-btn-secondary admin-btn-sm"
                  onClick={async () => {
                    try {
                      const blobUrl = await fetchAuthorizedFileUrl(url);
                      const link = document.createElement('a');
                      link.href = blobUrl;
                      link.download = file.originalName || file.fileKind || 'document';
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                    } catch (err) {
                      setToast({ message: err.message || 'Unable to download file', type: 'error' });
                    }
                  }}
                >
                  Download
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const canModifyOrReview = detail && !['finalized', 'cancelled', 'rejected'].includes(detail.status);
  const eligibleVendors = detail?.eligibleVendors || [];
  const notes = Array.isArray(detail?.notes) ? detail.notes : [];
  const history = detail?.statusHistory || [];
  const photos = detail?.photos || [];
  const bills = detail?.electricityBills || [];
  const stageIdx = detail ? STAGE_INDEX[detail.status] : undefined;
  const closedState = detail && ['rejected', 'cancelled'].includes(detail.status);
  const checklist = detail
    ? [
      { ok: Boolean(detail.customer?.phone), label: 'Customer contact', note: detail.customer?.phone ? 'Phone on file' : 'No phone number' },
      { ok: Boolean(detail.city && detail.state), label: 'Location', note: detail.city && detail.state ? `${detail.city}, ${detail.state}` : 'City or state missing' },
      { ok: Boolean(detail.capacityKw), label: 'Capacity', note: detail.capacityKw ? `${detail.capacityKw} kW` : detail.capacityPath === 'B' ? 'Estimate pending' : 'Not set' },
      { ok: photos.length > 0, label: 'Site photographs', note: photos.length ? `${photos.length} uploaded` : 'None uploaded' },
      { ok: bills.length > 0, label: 'Electricity bill', note: bills.length ? `${bills.length} uploaded` : 'None uploaded' },
    ]
    : [];
  const readyCount = checklist.filter((c) => c.ok).length;
  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'documents', label: 'Documents', count: photos.length + bills.length },
    { key: 'vendors', label: 'Vendors', count: (detail?.eligibleVendors || []).length },
    { key: 'discussion', label: 'Discussion', count: Array.isArray(detail?.notes) ? detail.notes.length : 0 },
    { key: 'history', label: 'History', count: (detail?.statusHistory || []).length },
  ];

  const modalTitles = {
    approve: 'Approve & Publish Requirement',
    changes: 'Request Changes from Customer',
    reject: 'Reject Requirement',
    cancel: 'Cancel Requirement',
    deadline: 'Set Bidding Deadline',
    modify: 'Modify Requirement Details',
  };

  return (
    <AdminLayout title="Requirement Review">
      <div className="admin-page">
        <nav className="admin-breadcrumb" aria-label="Breadcrumb">
          <button type="button" className="admin-breadcrumb__link" onClick={() => navigate('/admin/requirements')}>
            <ChevronLeft /> Requirements
          </button>
          <span aria-hidden="true">/</span>
          <span>{detail?.requirementCode || `#${id}`}</span>
        </nav>

        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>{detail?.title || `Requirement #${id}`}</h2>
            {detail && <StatusBadge status={detail.status} />}
          </div>
        </div>

        {detail && (closedState ? (
          <div className="admin-closed" role="status">
            This requirement was <strong>{detail.status}</strong>. No further review actions are available.
          </div>
        ) : (
          <ol className="admin-stepper" aria-label="Requirement progress">
            {STAGES.map((st, i) => {
              const done = stageIdx != null && i < stageIdx;
              const current = i === stageIdx;
              const flagged = current && detail.status === 'needs_changes';
              return (
                <li
                  key={st.key}
                  className={`admin-step${done ? ' is-done' : ''}${current ? ' is-current' : ''}${flagged ? ' is-flagged' : ''}`}
                  aria-current={current ? 'step' : undefined}
                >
                  <span className="admin-step__dot">{done ? <CheckIcon /> : i + 1}</span>
                  <span className="admin-step__label">
                    {st.label}
                    {flagged && <small>Changes requested</small>}
                  </span>
                </li>
              );
            })}
          </ol>
        ))}

        {loading && <p className="admin-loading">Loading requirement details...</p>}
        {error && <div className="admin-error" role="alert">{error}</div>}

        {!loading && detail && (
          <div className="admin-detail">
            <div className="admin-detail__main">
              <div className="admin-tabs" role="tablist">
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.key}
                    className={`admin-tab${tab === t.key ? ' is-active' : ''}`}
                    onClick={() => setTab(t.key)}
                  >
                    {t.label}
                    {t.count != null && <span className="admin-tab__count">{t.count}</span>}
                  </button>
                ))}
              </div>

              {tab === 'overview' && (
                <>
                  <section className="admin-section">
                    <h3 className="admin-section__title">Customer</h3>
                    <div className="admin-customer">
                      <span className="admin-customer__avatar" aria-hidden="true">{initialsOf(detail.customer?.fullName)}</span>
                      <div className="admin-customer__info">
                        <strong>{detail.customer?.fullName || 'Customer'}</strong>
                        <div className="admin-customer__links">
                          {detail.customer?.phone ? <a href={`tel:${detail.customer.phone}`}>{detail.customer.phone}</a> : <span>No phone</span>}
                          {detail.customer?.email ? <a href={`mailto:${detail.customer.email}`}>{detail.customer.email}</a> : <span>No email</span>}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Overview */}
                  <section className="admin-section">
                    <h3 className="admin-section__title">Requirement details</h3>
                    <dl className="admin-dl">
                      <Field label="Property Type"><span className="admin-cap">{detail.propertyType}</span></Field>
                      <Field label="Solutions">{(detail.solutionTypes || []).join(', ') || '—'}</Field>
                      <Field label="Capacity Path">
                        Path {detail.capacityPath} ({detail.capacityKnown ? 'Known' : 'ZBE Estimation'})
                      </Field>
                      <Field label="Capacity (kW)">{detail.capacityKw ? `${detail.capacityKw} kW` : 'Pending Estimation'}</Field>
                      <Field label="Location">{[detail.city, detail.state].filter(Boolean).join(', ') || '—'}</Field>
                      <Field label="Address / Area">{detail.locationText || '—'}</Field>
                      <Field label="Pincode">{detail.pincode || '—'}</Field>
                      <Field label="Purchase Model">{detail.purchaseModel || '—'}</Field>
                      <Field label="Financing Required">{detail.wantsFinancing ? 'Yes' : 'No'}</Field>
                      <Field label="System Type">{detail.systemType || '—'}</Field>
                      <Field label="Timeline">{detail.timeline || '—'}</Field>
                      <Field label="Bidding Deadline">
                        {detail.biddingDeadline ? new Date(detail.biddingDeadline).toLocaleString() : 'Not set'}
                      </Field>
                      <Field label="Created">{new Date(detail.createdAt).toLocaleString()}</Field>
                    </dl>
                    {detail.notes && typeof detail.notes === 'string' && (
                      <div className="admin-callout">
                        <strong>Customer Notes:</strong> {detail.notes}
                      </div>
                    )}
                  </section>

                  {/* Path B Capacity Estimation Form */}
                  {detail.capacityPath === 'B' && (
                    <section className="admin-section admin-section--warn">
                      <div className="admin-section__head">
                        <h3>Path B — Capacity Estimation</h3>
                        <div className="admin-section__meta">
                          Fee: <strong>₹{detail.estimation?.feeAmount ?? 0}</strong> ({detail.estimation?.feeStatus || 'pending'}) •
                          Status: <strong>{detail.estimation?.status || 'requested'}</strong>
                        </div>
                      </div>

                      <form onSubmit={handleEstimateSubmit} className="admin-form-grid">
                        <div className="admin-form-group">
                          <label htmlFor="est-kw">Recommended Capacity (kW) *</label>
                          <input
                            id="est-kw"
                            type="number"
                            step="0.1"
                            min="0.1"
                            value={estKw}
                            onChange={(e) => setEstKw(e.target.value)}
                            required
                          />
                        </div>
                        <div className="admin-form-group">
                          <label htmlFor="est-bill">Avg Monthly Bill (₹)</label>
                          <input
                            id="est-bill"
                            type="number"
                            step="1"
                            min="0"
                            value={estBill}
                            onChange={(e) => setEstBill(e.target.value)}
                          />
                        </div>
                        <div className="admin-form-group">
                          <label htmlFor="est-units">Avg Monthly Units (kWh)</label>
                          <input
                            id="est-units"
                            type="number"
                            step="1"
                            min="0"
                            value={estUnits}
                            onChange={(e) => setEstUnits(e.target.value)}
                          />
                        </div>
                        <div className="admin-form-group admin-form-group--full">
                          <label htmlFor="est-remarks">Engineer Remarks</label>
                          <input
                            id="est-remarks"
                            type="text"
                            value={estRemarks}
                            onChange={(e) => setEstRemarks(e.target.value)}
                            placeholder="Sizing rationale, roof feasibility, subsidy notes..."
                          />
                        </div>
                        <div>
                          <button type="submit" className="admin-btn-primary" disabled={savingEstimate}>
                            {savingEstimate ? 'Saving...' : 'Save Capacity Estimate'}
                          </button>
                        </div>
                      </form>
                    </section>
                  )}

                </>
              )}
              {tab === 'documents' && (
                <>
                  {/* Photos & Electricity Bills */}
                  <section className="admin-section">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: photos.length === 0 ? 0 : 12 }}>
                      <h3 className="admin-section__title" style={{ marginBottom: 0 }}>Site Photographs ({photos.length})</h3>
                      {photos.length > 0 && (
                        <button
                          type="button"
                          className="admin-btn-secondary admin-btn-sm"
                          onClick={async () => {
                            let failed = 0;
                            for (const file of photos) {
                              try {
                                const url = getRequirementFileUrl(file.filePath);
                                const blobUrl = await fetchAuthorizedFileUrl(url);
                                const link = document.createElement('a');
                                link.href = blobUrl;
                                link.download = file.originalName || file.fileKind || 'document';
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                              } catch {
                                failed += 1;
                              }
                            }
                            if (failed > 0) {
                              setToast({ message: `Failed to download ${failed} file(s)`, type: 'error' });
                            }
                          }}
                        >
                          Download All
                        </button>
                      )}
                    </div>
                    {renderFileGrid(photos, 'No site photographs uploaded.')}
                  </section>

                  <section className="admin-section">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: bills.length === 0 ? 0 : 12 }}>
                      <h3 className="admin-section__title" style={{ marginBottom: 0 }}>
                        Electricity Bills — Admin &amp; Customer Only ({bills.length})
                      </h3>
                      {bills.length > 0 && (
                        <button
                          type="button"
                          className="admin-btn-secondary admin-btn-sm"
                          onClick={async () => {
                            let failed = 0;
                            for (const file of bills) {
                              try {
                                const url = getRequirementFileUrl(file.filePath);
                                const blobUrl = await fetchAuthorizedFileUrl(url);
                                const link = document.createElement('a');
                                link.href = blobUrl;
                                link.download = file.originalName || file.fileKind || 'document';
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                              } catch {
                                failed += 1;
                              }
                            }
                            if (failed > 0) {
                              setToast({ message: `Failed to download ${failed} file(s)`, type: 'error' });
                            }
                          }}
                        >
                          Download All
                        </button>
                      )}
                    </div>
                    {renderFileGrid(bills, 'No electricity bills uploaded.')}
                  </section>

                </>
              )}
              {tab === 'vendors' && (
                <>
                  {/* Eligible Vendors */}
                  <section className="admin-section">
                    <h3 className="admin-section__title">Eligible Vendors ({eligibleVendors.length})</h3>
                    {eligibleVendors.length === 0 ? (
                      <p className="admin-muted">
                        {detail.status === 'open_for_bidding'
                          ? 'No approved vendors matched the city/state eligibility rule.'
                          : 'Eligible vendors are computed when the requirement is approved and published.'}
                      </p>
                    ) : (
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Company</th>
                              <th>Type</th>
                              <th>Location</th>
                              <th>Notified At</th>
                            </tr>
                          </thead>
                          <tbody>
                            {eligibleVendors.map((v) => (
                              <tr key={v.vendorId}>
                                <td>{v.companyName}</td>
                                <td className="admin-upper">{v.vendorType}</td>
                                <td>{[v.city, v.state].filter(Boolean).join(', ')}</td>
                                <td>{v.notifiedAt ? new Date(v.notifiedAt).toLocaleString() : '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                </>
              )}
              {tab === 'discussion' && (
                <>
                  {/* Discussion & Internal Notes */}
                  <section className="admin-section">
                    <h3 className="admin-section__title">Notes &amp; Customer Discussion ({notes.length})</h3>
                    {notes.length === 0 ? (
                      <p className="admin-muted" style={{ marginBottom: 14 }}>No notes added yet.</p>
                    ) : (
                      <div className="admin-notes">
                        {notes.map((n) => (
                          <div key={n.id} className={`admin-note${n.isInternal ? ' admin-note--internal' : ''}`}>
                            <div className="admin-note__meta">
                              <span>
                                <strong>{n.authorName}</strong> •{' '}
                                <span className="admin-note__tag">
                                  {n.isInternal ? 'Internal Note' : 'Customer Visible'}
                                </span>
                              </span>
                              <span>{new Date(n.createdAt).toLocaleString()}</span>
                            </div>
                            <div className="admin-note__body">{n.note}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    <form onSubmit={handleAddNote} className="admin-note-form">
                      <textarea
                        rows="2"
                        className="admin-input"
                        aria-label="Note"
                        placeholder="Write an internal note or customer-visible discussion message..."
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                      />
                      <div className="admin-note-form__row">
                        <label className="admin-check">
                          <input
                            type="checkbox"
                            checked={noteInternal}
                            onChange={(e) => setNoteInternal(e.target.checked)}
                          />
                          Internal note only (hidden from customer)
                        </label>
                        <button type="submit" className="admin-btn-primary" disabled={savingNote}>
                          {savingNote ? 'Posting...' : 'Add Note'}
                        </button>
                      </div>
                    </form>
                  </section>

                </>
              )}
              {tab === 'history' && (
                <>
                  {/* Status History */}
                  <section className="admin-section">
                    <h3 className="admin-section__title">Status History ({history.length})</h3>
                    {history.length === 0 ? (
                      <p className="admin-muted">No status history recorded.</p>
                    ) : (
                      <ol className="admin-timeline">
                        {history.map((h) => (
                          <li key={h.id} className="admin-timeline__item">
                            <span className="admin-timeline__dot" aria-hidden="true" />
                            <div className="admin-timeline__top">
                              <strong>{h.title || h.toStatus}</strong>
                              <time>{new Date(h.createdAt).toLocaleString()}</time>
                            </div>
                            <div className="admin-cell-sub">
                              {h.fromStatus || '—'} → <strong>{h.toStatus}</strong>
                              {h.actorName ? ` • ${h.actorName}` : ''}
                            </div>
                            {h.description && <p className="admin-timeline__desc">{h.description}</p>}
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>
                </>
              )}
            </div>

            <aside className="admin-detail__aside">
              {canModifyOrReview && (
                <section className="admin-section">
                  <h3 className="admin-section__title">Actions</h3>
                  <div className="admin-action-stack">
                    {['submitted', 'awaiting_estimation'].includes(detail.status) && (
                      <button type="button" className="admin-btn-secondary" disabled={submitting} onClick={handleStartReview}>
                        Start review
                      </button>
                    )}
                    <button type="button" className="admin-btn-primary" onClick={() => openModal('approve')}>
                      Approve &amp; Publish
                    </button>
                    <button type="button" className="admin-btn-secondary" onClick={() => openModal('modify')}>
                      Modify details
                    </button>
                    <button type="button" className="admin-btn-warn" onClick={() => openModal('changes')}>
                      Request changes
                    </button>
                    <button type="button" className="admin-btn-outline" onClick={() => openModal('deadline')}>
                      Set deadline
                    </button>
                    <div className="admin-action-split">
                      <button type="button" className="admin-btn-danger" onClick={() => openModal('reject')}>
                        Reject
                      </button>
                      <button type="button" className="admin-btn-danger-outline" onClick={() => openModal('cancel')}>
                        Cancel
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {canModifyOrReview && (
                <section className="admin-section">
                  <div className="admin-section__head">
                    <h3>Review checklist</h3>
                    <span className="admin-section__meta"><strong>{readyCount}</strong> of {checklist.length} complete</span>
                  </div>
                  <ul className="admin-checklist">
                    {checklist.map((c) => (
                      <li key={c.label} className={c.ok ? 'is-ok' : 'is-missing'}>
                        <span className="admin-checklist__mark">{c.ok ? <CheckIcon /> : null}</span>
                        <span>
                          <strong>{c.label}</strong>
                          <small>{c.note}</small>
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="admin-section">
                <h3 className="admin-section__title">Summary</h3>
                <dl className="admin-facts">
                  <div><dt>Capacity</dt><dd>{detail.capacityKw ? `${detail.capacityKw} kW` : 'Pending estimation'}</dd></div>
                  <div><dt>Property</dt><dd className="admin-cap">{detail.propertyType || '—'}</dd></div>
                  <div><dt>Location</dt><dd>{[detail.city, detail.state].filter(Boolean).join(', ') || '—'}</dd></div>
                  <div>
                    <dt>Bidding deadline</dt>
                    <dd>{detail.biddingDeadline ? new Date(detail.biddingDeadline).toLocaleString() : 'Not set'}</dd>
                  </div>
                  <div><dt>Eligible vendors</dt><dd>{eligibleVendors.length}</dd></div>
                  <div><dt>Created</dt><dd>{new Date(detail.createdAt).toLocaleDateString()}</dd></div>
                </dl>
              </section>
            </aside>
          </div>
        )}

        {/* File Preview Modal */}
        {previewDoc && (
          <div className="admin-modal-overlay" onClick={() => setPreviewDoc(null)}>
            <div className="admin-modal admin-modal--wide" onClick={(e) => e.stopPropagation()}>
              <div className="admin-modal__head">
                <strong>{previewDoc.originalName || previewDoc.fileKind}</strong>
                <button
                  type="button"
                  className="admin-icon-btn"
                  aria-label="Close preview"
                  onClick={() => setPreviewDoc(null)}
                >
                  <CloseIcon />
                </button>
              </div>
              <div className="admin-modal__body">
                {isImageFile(previewDoc) ? (
                  <AuthImage src={previewDoc.url} alt={previewDoc.originalName} style={{ maxWidth: '100%', maxHeight: '72vh' }} />
                ) : (
                  <AuthFrame src={previewDoc.url} title={previewDoc.originalName} style={{ width: '100%', height: '72vh', border: 'none' }} />
                )}
              </div>
            </div>
          </div>
        )}

        {/* Action Modals */}
        {actionModal && (
          <div className="admin-modal-overlay" onClick={() => setActionModal(null)}>
            <form
              className="admin-modal"
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleConfirmAction}
            >
              <h3 className="admin-modal__title">{modalTitles[actionModal.type]}</h3>

              {actionModal.type === 'approve' && (
                <div className="admin-form-group">
                  <label htmlFor="bidding-days">Bidding Window (Days)</label>
                  <input
                    id="bidding-days"
                    type="number"
                    min="1"
                    max="90"
                    value={biddingDays}
                    onChange={(e) => setBiddingDays(e.target.value)}
                  />
                  <small>
                    Eligible vendors matching the {detail?.propertyType === 'residential' ? 'city' : 'state'} will be notified immediately.
                  </small>
                </div>
              )}

              {actionModal.type === 'deadline' && (
                <div className="admin-form-group">
                  <label htmlFor="deadline-date">New Bidding Deadline (Date &amp; Time)</label>
                  <input
                    id="deadline-date"
                    type="datetime-local"
                    value={deadlineDate}
                    onChange={(e) => setDeadlineDate(e.target.value)}
                  />
                </div>
              )}

              {(actionModal.type === 'changes' || actionModal.type === 'reject' || actionModal.type === 'cancel') && (
                <div className="admin-form-group">
                  <label htmlFor="action-text">
                    {actionModal.type === 'changes'
                      ? 'Message to Customer (Required)'
                      : actionModal.type === 'reject'
                        ? 'Rejection Reason (Required)'
                        : 'Cancellation Reason (Optional)'}
                  </label>
                  <textarea
                    id="action-text"
                    rows="3"
                    value={actionText}
                    onChange={(e) => setActionText(e.target.value)}
                    required={actionModal.type === 'changes' || actionModal.type === 'reject'}
                    placeholder="Enter details..."
                  />
                </div>
              )}

              {actionModal.type === 'modify' && (
                <>
                  <div className="admin-form-group">
                    <label htmlFor="m-title">Title</label>
                    <input
                      id="m-title"
                      type="text"
                      value={modifyForm.title}
                      onChange={(e) => setModifyForm((p) => ({ ...p, title: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="admin-form-row">
                    <div className="admin-form-group">
                      <CustomDropdown
                        label="Property Type"
                        value={modifyForm.propertyType}
                        onChange={(val) => setModifyForm((p) => ({ ...p, propertyType: val }))}
                        options={PROPERTY_TYPE_OPTIONS}
                      />
                    </div>
                    <div className="admin-form-group">
                      <label htmlFor="m-capacity">Capacity (kW)</label>
                      <input
                        id="m-capacity"
                        type="number"
                        step="0.1"
                        value={modifyForm.capacityKw}
                        onChange={(e) => setModifyForm((p) => ({ ...p, capacityKw: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="admin-form-row">
                    <div className="admin-form-group">
                      <CustomDropdown
                        label="State"
                        placeholder="Select state"
                        value={modifyForm.state}
                        onChange={(val) => setModifyForm((p) => ({ ...p, state: val, city: '' }))}
                        options={[
                          { value: '', label: 'Select state' },
                          ...INDIA_STATES.map((st) => ({ value: st, label: st })),
                        ]}
                      />
                    </div>
                    <div className="admin-form-group">
                      <CustomDropdown
                        label="City"
                        placeholder="Select city"
                        value={modifyForm.city}
                        onChange={(val) => setModifyForm((p) => ({ ...p, city: val }))}
                        options={[
                          { value: '', label: 'Select city' },
                          ...getCitiesForState(modifyForm.state).map((c) => ({ value: c, label: c })),
                        ]}
                      />
                    </div>
                  </div>
                  <div className="admin-form-group">
                    <label htmlFor="m-address">Area / Address</label>
                    <input
                      id="m-address"
                      type="text"
                      value={modifyForm.locationText}
                      onChange={(e) => setModifyForm((p) => ({ ...p, locationText: e.target.value }))}
                    />
                  </div>
                  <div className="admin-form-group">
                    <label htmlFor="m-notes">Notes</label>
                    <textarea
                      id="m-notes"
                      rows="2"
                      value={modifyForm.notes}
                      onChange={(e) => setModifyForm((p) => ({ ...p, notes: e.target.value }))}
                    />
                  </div>
                </>
              )}

              <div className="admin-modal__actions">
                <button
                  type="button"
                  className="admin-btn-secondary"
                  onClick={() => setActionModal(null)}
                  disabled={submitting}
                >
                  Close
                </button>
                <button type="submit" disabled={submitting} className="admin-btn-primary">
                  {submitting ? 'Submitting...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        )}

        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast({ message: '', type: 'success' })}
        />
      </div>
    </AdminLayout>
  );
}