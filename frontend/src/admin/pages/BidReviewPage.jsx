import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import { AuthImage, AuthFrame } from '../../components/AuthImage.jsx';
import {
  getAdminBidById,
  approveAdminBid,
  rejectAdminBid,
  extendRequirementBidding,
} from '../../api/admin.js';
import { getBidFileUrl } from '../../api/bids.js';
import { getRequirementFileUrl } from '../../api/customer.js';
import { fetchAuthorizedFileUrl } from '../../api/client.js';
import '../styles/AdminPage.css';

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

function Field({ label, children }) {
  return (
    <div className="admin-dl__item">
      <dt className="admin-dl__label">{label}</dt>
      <dd className="admin-dl__value">{children}</dd>
    </div>
  );
}

export default function BidReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const [previewDoc, setPreviewDoc] = useState(null);
  const [actionModal, setActionModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [biddingDays, setBiddingDays] = useState('7');
  const [deadlineDate, setDeadlineDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadBid = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminBidById(id);
      setDetail(data);
    } catch (err) {
      setError(err.message || 'Failed to load bid details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBid();
  }, [loadBid]);

  useEffect(() => {
    if (!previewDoc && !actionModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        setPreviewDoc(null);
        setActionModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewDoc, actionModal, submitting]);

  const isImageFile = (file) =>
    file?.mimeType?.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file?.filePath || '');

  const openModal = (type) => {
    setRejectReason('');
    if (type === 'extend' && detail?.requirement?.biddingDeadline) {
      const dt = new Date(detail.requirement.biddingDeadline);
      if (!Number.isNaN(dt.getTime())) {
        setDeadlineDate(dt.toISOString().slice(0, 16));
      }
    } else {
      setDeadlineDate('');
    }
    setActionModal({ type });
  };

  const handleConfirmAction = async (e) => {
    e.preventDefault();
    if (!actionModal || !detail) return;

    try {
      setSubmitting(true);
      if (actionModal.type === 'approve') {
        await approveAdminBid(id);
        setToast({ message: 'Bid verified and made live for customer.', type: 'success' });
      } else if (actionModal.type === 'reject') {
        if (!rejectReason.trim()) {
          setToast({ message: 'Rejection reason is required.', type: 'error' });
          setSubmitting(false);
          return;
        }
        await rejectAdminBid(id, rejectReason.trim());
        setToast({ message: 'Bid rejected and vendor notified.', type: 'success' });
      } else if (actionModal.type === 'extend') {
        const payload = deadlineDate
          ? { biddingDeadline: new Date(deadlineDate).toISOString() }
          : { biddingDays: Number(biddingDays) };
        await extendRequirementBidding(detail.requirementId, payload);
        setToast({ message: 'Bidding deadline extended.', type: 'success' });
      }
      setActionModal(null);
      await loadBid();
    } catch (err) {
      setToast({ message: err.message || 'Action failed', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const req = detail?.requirement || {};
  const vendor = detail?.vendor || {};
  const canVerify = detail && ['pending_verification', 'rejected'].includes(detail.status);
  const canReject = detail && !['won', 'lost', 'withdrawn'].includes(detail.status);
  const canExtend = detail && !['finalized', 'cancelled', 'rejected'].includes(req.status);
  const isAmc = req.type === 'om';

  return (
    <AdminLayout title={detail ? `Bid #${detail.id} Verification` : 'Bid Verification'}>
      <div className="admin-page">
        <nav className="admin-breadcrumb" aria-label="Breadcrumb">
          <button
            type="button"
            className="admin-breadcrumb__link"
            onClick={() => navigate('/admin/bids')}
          >
            <ChevronLeft /> Bids Queue
          </button>
          <span aria-hidden="true">/</span>
          <span>Bid #{id}</span>
        </nav>

        {loading && <p className="admin-loading">Loading bid details…</p>}

        {!loading && (error || !detail) && (
          <>
            <div className="admin-error" role="alert">
              {error || 'Bid not found'}
            </div>
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={() => navigate('/admin/bids')}
            >
              ← Back to Bids Queue
            </button>
          </>
        )}

        {!loading && detail && (
          <>
            <div className="admin-page-header">
              <div className="admin-page-title">
                <h2>
                  Bid #{detail.id} · {vendor.companyName || 'Vendor'}
                </h2>
                <StatusBadge status={detail.status} />
              </div>

              <div className="admin-header-actions">
                {canVerify && (
                  <button
                    type="button"
                    className="admin-btn-primary"
                    onClick={() => openModal('approve')}
                  >
                    Approve Bid (Make Live)
                  </button>
                )}
                {canReject && (
                  <button
                    type="button"
                    className="admin-btn-danger"
                    onClick={() => openModal('reject')}
                  >
                    Reject Bid
                  </button>
                )}
                {canExtend && (
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    onClick={() => openModal('extend')}
                  >
                    Extend Deadline
                  </button>
                )}
              </div>
            </div>

            <p className="admin-muted" style={{ marginBottom: 16 }}>
              For <strong>{req.requirementCode || `REQ-${req.id}`}</strong> ({req.title || 'Requirement'}) · Submitted{' '}
              {detail.submittedAt ? new Date(detail.submittedAt).toLocaleString() : '—'}
            </p>

            {detail.rejectReason && (
              <div className="admin-error" role="status">
                <strong>Rejection Reason:</strong> {detail.rejectReason}
              </div>
            )}

            <div className="admin-two-col">
              {/* LEFT COLUMN: BID + VENDOR + DOCUMENTS */}
              <div className="admin-kv-stack">
                <section className="admin-section">
                  <div className="admin-section__head">
                    <h3 className="admin-section__title">Vendor Bid Proposal</h3>
                    <span className="admin-section__meta">
                      Total:{' '}
                      <strong style={{ color: 'var(--ap-green)' }}>
                        ₹{Number(detail.totalPrice || 0).toLocaleString('en-IN')}
                      </strong>
                    </span>
                  </div>

                  <dl className="admin-dl">
                    <Field label="Total Price">
                      <span style={{ color: 'var(--ap-green)' }}>
                        ₹{Number(detail.totalPrice || 0).toLocaleString('en-IN')}
                      </span>
                    </Field>
                    {isAmc ? (
                      <>
                        <Field label="Monthly Price">
                          ₹{Number(detail.monthlyPrice || 0).toLocaleString('en-IN')}/mo
                        </Field>
                        <Field label="Visits / Year">{detail.amcVisits ?? '—'}</Field>
                      </>
                    ) : (
                      <>
                        <Field label="Subsidy Estimate">
                          {detail.subsidyEstimate
                            ? `₹${Number(detail.subsidyEstimate).toLocaleString('en-IN')}`
                            : '—'}
                        </Field>
                        <Field label="EMI / Financing">
                          {detail.emiAvailable ? 'EMI Yes' : 'No EMI'} ·{' '}
                          {detail.financingAssist ? 'Loan Assist' : 'Standard'}
                        </Field>
                      </>
                    )}
                    {!isAmc && (
                      <>
                        <Field label="Panel Brand">{detail.panelBrand || '—'}</Field>
                        <Field label="Inverter Brand">{detail.inverterBrand || '—'}</Field>
                        <Field label="Cable Brand">{detail.cableBrand || '—'}</Field>
                        <Field
                          label={`Battery Brand ${req.includesBattery ? '(Required)' : ''}`}
                        >
                          <span
                            style={
                              req.includesBattery && !detail.batteryBrand
                                ? { color: 'var(--ap-danger)' }
                                : undefined
                            }
                          >
                            {detail.batteryBrand || (req.includesBattery ? 'MISSING' : 'N/A')}
                          </span>
                        </Field>
                        <Field label="Warranty">
                          {detail.warrantyYears ? `${detail.warrantyYears} Years` : '—'}
                        </Field>
                        <Field label="Install Timeline">
                          {detail.installTimelineDays
                            ? `${detail.installTimelineDays} Days`
                            : detail.installWeeks
                              ? `${detail.installWeeks} Weeks`
                              : '—'}
                        </Field>
                      </>
                    )}
                  </dl>

                  {isAmc && detail.amcCoverage?.length > 0 && (
                    <div className="admin-callout">
                      <strong>AMC Coverage:</strong> {detail.amcCoverage.join(', ')}
                    </div>
                  )}

                  {detail.notes && (
                    <div className="admin-callout">
                      <strong>Proposal Notes:</strong> {detail.notes}
                    </div>
                  )}
                </section>

                <section className="admin-section">
                  <h3 className="admin-section__title">Vendor Information</h3>
                  <dl className="admin-dl">
                    <Field label="Company">
                      {vendor.companyName || '—'}{' '}
                      {vendor.vendorType ? `(${vendor.vendorType})` : ''}
                    </Field>
                    <Field label="Location">
                      {[vendor.city, vendor.state].filter(Boolean).join(', ') || '—'}
                    </Field>
                    <Field label="GST / Phone">
                      {vendor.gstNumber || '—'}
                      {vendor.phone ? ` · ${vendor.phone}` : ''}
                    </Field>
                    <Field label="Track Record">
                      ★ {vendor.rating ?? 0} ({vendor.reviewsCount ?? 0}) ·{' '}
                      {vendor.projectsCompleted ?? 0} projects
                    </Field>
                  </dl>
                </section>

                <section className="admin-section">
                  <h3 className="admin-section__title">
                    Bid Documents ({detail.documents?.length || 0})
                  </h3>
                  {!detail.documents?.length ? (
                    <p className="admin-muted">No bid documents uploaded.</p>
                  ) : (
                    <div className="admin-files">
                      {detail.documents.map((doc) => {
                        const url = getBidFileUrl(doc.filePath);
                        return (
                          <div key={doc.id} className="admin-file">
                            {isImageFile(doc) ? (
                              <AuthImage
                                src={url}
                                alt={doc.originalName || 'Bid doc'}
                                onClick={() => setPreviewDoc({ ...doc, url })}
                                style={{
                                  width: '100%',
                                  height: '130px',
                                  objectFit: 'cover',
                                  borderRadius: '8px',
                                  cursor: 'pointer',
                                }}
                              />
                            ) : (
                              <div className="admin-file__doc">
                                <FileIcon />
                                <span>{doc.originalName || 'Document'}</span>
                              </div>
                            )}
                            <div className="admin-file__name">
                              {doc.originalName || doc.filePath}
                            </div>
                            <div className="admin-file__actions">
                              <button
                                type="button"
                                className="admin-btn-secondary admin-btn-sm"
                                onClick={() => setPreviewDoc({ ...doc, url })}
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
                                    setToast({
                                      message: err.message || 'Unable to open file',
                                      type: 'error',
                                    });
                                  }
                                }}
                              >
                                Open Tab
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              {/* RIGHT COLUMN: REQUIREMENT + AUDIT HISTORY */}
              <div className="admin-kv-stack">
                <section className="admin-section">
                  <div className="admin-section__head">
                    <h3 className="admin-section__title">Requirement Specification</h3>
                    <button
                      type="button"
                      className="admin-btn-secondary admin-btn-sm"
                      onClick={() => navigate(`/admin/requirements/${req.id}`)}
                    >
                      Open Requirement →
                    </button>
                  </div>

                  <dl className="admin-dl">
                    <Field label="Title & Code">
                      {req.title || '—'} ({req.requirementCode || `REQ-${req.id}`})
                    </Field>
                    <Field label="Property & Capacity">
                      <span className="admin-cap">
                        {req.propertyType || '—'} ·{' '}
                        {req.capacityKw ? `${req.capacityKw} kW` : 'TBD'}
                      </span>
                    </Field>
                    <Field label="Battery Required">
                      {req.includesBattery ? 'Yes (Mandatory)' : 'No'}
                    </Field>
                    <Field label="Location">
                      {[req.city, req.state].filter(Boolean).join(', ') || '—'}
                      {req.pincode ? ` · PIN ${req.pincode}` : ''}
                    </Field>
                    <Field label="Bidding Deadline">
                      {req.biddingDeadline
                        ? new Date(req.biddingDeadline).toLocaleString()
                        : 'Not set'}
                    </Field>
                    <Field label="Customer">
                      {req.customer?.fullName || 'Customer'}
                      {req.customer?.phone ? ` · ${req.customer.phone}` : ''}
                    </Field>
                  </dl>

                  {req.notes && (
                    <div className="admin-callout">
                      <strong>Customer Notes:</strong> {req.notes}
                    </div>
                  )}

                  {req.photos?.length > 0 && (
                    <div className="admin-tags-block">
                      <span className="admin-dl__label">Site Photos</span>
                      <div className="admin-tags">
                        {req.photos.slice(0, 4).map((p) => {
                          const url = getRequirementFileUrl(p.filePath);
                          return (
                            <AuthImage
                              key={p.id}
                              src={url}
                              alt={p.originalName || 'Site photo'}
                              onClick={() => setPreviewDoc({ ...p, url })}
                              style={{
                                width: '88px',
                                height: '68px',
                                objectFit: 'cover',
                                borderRadius: '8px',
                                border: '1px solid var(--ap-border)',
                                cursor: 'pointer',
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>

                <section className="admin-section">
                  <h3 className="admin-section__title">
                    Bid Audit History ({detail.statusHistory?.length || 0})
                  </h3>
                  {!detail.statusHistory?.length ? (
                    <p className="admin-muted">No history recorded.</p>
                  ) : (
                    <ol className="admin-timeline">
                      {detail.statusHistory.map((h) => (
                        <li key={h.id} className="admin-timeline__item">
                          <span className="admin-timeline__dot" aria-hidden="true" />
                          <div className="admin-timeline__top">
                            <strong>
                              {h.fromStatus ? `${h.fromStatus} → ` : ''}
                              {h.toStatus}
                            </strong>
                            <time>{new Date(h.createdAt).toLocaleString()}</time>
                          </div>
                          {h.remarks && <p className="admin-timeline__desc">{h.remarks}</p>}
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              </div>
            </div>
          </>
        )}

        {/* Action Modal */}
        {actionModal && (
          <div
            className="admin-modal-overlay"
            onClick={() => !submitting && setActionModal(null)}
            role="presentation"
          >
            <div
              className="admin-modal"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="admin-modal__title">
                {actionModal.type === 'approve' && 'Approve & Publish Bid'}
                {actionModal.type === 'reject' && 'Reject Bid'}
                {actionModal.type === 'extend' && 'Extend Bidding Deadline'}
              </h3>

              <form onSubmit={handleConfirmAction}>
                {actionModal.type === 'approve' && (
                  <p className="admin-muted" style={{ color: 'var(--ap-text)', lineHeight: 1.5 }}>
                    Approving this bid will make it live for customer{' '}
                    <strong>{req.customer?.fullName || 'Customer'}</strong> on{' '}
                    <strong>{req.title}</strong> and send notifications to both customer and vendor.
                  </p>
                )}

                {actionModal.type === 'reject' && (
                  <div className="admin-form-group">
                    <label htmlFor="bid-reject-reason">
                      Rejection Reason (sent to vendor) *
                    </label>
                    <textarea
                      id="bid-reject-reason"
                      rows={3}
                      required
                      placeholder="Explain why this bid was rejected (e.g., incomplete specs, mismatched brand)..."
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                    />
                  </div>
                )}

                {actionModal.type === 'extend' && (
                  <>
                    <div className="admin-form-group">
                      <label htmlFor="bid-deadline-dt">Specific Deadline Date &amp; Time</label>
                      <input
                        id="bid-deadline-dt"
                        type="datetime-local"
                        value={deadlineDate}
                        onChange={(e) => setDeadlineDate(e.target.value)}
                      />
                    </div>
                    <div className="admin-form-group">
                      <label htmlFor="bid-extend-days">
                        Or Extend By Days (if date left blank)
                      </label>
                      <input
                        id="bid-extend-days"
                        type="number"
                        min={1}
                        max={90}
                        value={biddingDays}
                        onChange={(e) => setBiddingDays(e.target.value)}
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
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={
                      actionModal.type === 'reject' ? 'admin-btn-danger' : 'admin-btn-primary'
                    }
                    disabled={submitting}
                  >
                    {submitting ? 'Saving…' : 'Confirm'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* File Preview Modal */}
        {previewDoc && (
          <div
            className="admin-modal-overlay"
            onClick={() => setPreviewDoc(null)}
            role="presentation"
          >
            <div
              className="admin-modal admin-modal--wide"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="admin-modal__head">
                <strong>{previewDoc.originalName || 'Document Preview'}</strong>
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
                  <AuthImage
                    src={previewDoc.url}
                    alt={previewDoc.originalName || 'Preview'}
                    style={{ maxWidth: '100%', maxHeight: '72vh', borderRadius: '8px' }}
                  />
                ) : (
                  <AuthFrame
                    src={previewDoc.url}
                    title={previewDoc.originalName || 'Document'}
                    style={{ width: '100%', height: '72vh', border: 'none' }}
                  />
                )}
              </div>
            </div>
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
