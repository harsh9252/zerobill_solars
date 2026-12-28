import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import { AuthImage, AuthFrame } from '../../components/AuthImage.jsx';
import {
  getVendorById,
  startVendorKycReview,
  approveVendorKyc,
  rejectVendorKyc,
  suspendVendor,
  activateVendor,
} from '../../api/admin.js';
import { fetchAuthorizedFileUrl } from '../../api/client.js';
import { getUploadUrl } from '../../api/vendor.js';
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
  (name || 'V')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

const humanize = (v) => String(v || 'other').replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

const STAGES = [
  { key: 'draft', label: 'Draft' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'under_review', label: 'Under review' },
  { key: 'approved', label: 'Approved' },
];

const STAGE_INDEX = {
  draft: 0,
  submitted: 1,
  under_review: 2,
  correction_requested: 2,
  approved: 3,
};

function Field({ label, children }) {
  return (
    <div className="admin-dl__item">
      <dt className="admin-dl__label">{label}</dt>
      <dd className="admin-dl__value">{children}</dd>
    </div>
  );
}

export default function VendorKycReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [tab, setTab] = useState('overview');

  const [perDocReasons, setPerDocReasons] = useState({});
  const [previewDoc, setPreviewDoc] = useState(null);
  const [actionModal, setActionModal] = useState(null); // { type: 'approve'|'correction'|'reject'|'suspend'|'activate' }
  const [actionNote, setActionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadVendor = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getVendorById(id);
      setDetail(data);
    } catch (err) {
      setError(err.message || 'Failed to load vendor details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadVendor();
  }, [loadVendor]);

  const openModal = (type) => {
    setActionNote('');
    setActionModal({ type });
  };

  const handleStartReview = async () => {
    try {
      setSubmitting(true);
      await startVendorKycReview(id);
      setToast({ message: 'Vendor KYC is now under review.', type: 'success' });
      await loadVendor();
    } catch (err) {
      setToast({ message: err.message || 'Failed to start KYC review.', type: 'error' });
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
        await approveVendorKyc(id, actionNote.trim());
        setToast({ message: 'Vendor KYC approved successfully.', type: 'success' });
      } else if (type === 'correction' || type === 'reject') {
        if (!actionNote.trim()) {
          setToast({ message: 'Reason is required.', type: 'error' });
          setSubmitting(false);
          return;
        }
        const perDocument = Object.entries(perDocReasons)
          .filter(([, reason]) => reason && reason.trim())
          .map(([docId, reason]) => ({ docId: Number(docId), reason: reason.trim() }));

        await rejectVendorKyc(id, {
          reason: actionNote.trim(),
          mode: type === 'correction' ? 'correction' : 'reject',
          perDocument,
        });
        setPerDocReasons({});
        setToast({
          message: type === 'correction' ? 'KYC corrections requested.' : 'Vendor KYC rejected.',
          type: 'success',
        });
      } else if (type === 'suspend') {
        await suspendVendor(id, actionNote.trim());
        setToast({ message: 'Vendor suspended.', type: 'success' });
      } else if (type === 'activate') {
        await activateVendor(id, actionNote.trim());
        setToast({ message: 'Vendor activated.', type: 'success' });
      }

      setActionModal(null);
      await loadVendor();
    } catch (err) {
      setToast({ message: err.message || 'Action failed', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const vendor = detail?.vendor;
  const documents = detail?.documents || [];
  const bankAccounts = detail?.bankAccounts || [];
  const serviceAreas = detail?.serviceAreas || [];
  const brands = detail?.brands || [];
  const securityCheques = detail?.securityCheques || [];
  const history = detail?.history || [];

  const isImageFile = (doc) =>
    doc?.mime_type?.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(doc?.file_path || '');

  const status = vendor?.kyc_status;
  const stageIdx = status ? STAGE_INDEX[status] : undefined;
  const closedState = status === 'rejected' || status === 'suspended';
  const approvedDocs = documents.filter((d) => d.review_status === 'approved').length;
  const missingIds = [!vendor?.gst_number && 'GST', !vendor?.pan_number && 'PAN'].filter(Boolean);

  const checklist = vendor
    ? [
      {
        ok: missingIds.length === 0,
        label: 'Business identifiers',
        note: missingIds.length === 0 ? 'GST and PAN on file' : `${missingIds.join(' and ')} missing`,
      },
      {
        ok: documents.length > 0 && approvedDocs === documents.length,
        label: 'KYC documents',
        note: documents.length === 0 ? 'None uploaded' : `${approvedDocs} of ${documents.length} approved`,
      },
      {
        ok: bankAccounts.length > 0,
        label: 'Bank account',
        note: bankAccounts.length ? `${bankAccounts.length} added` : 'None added',
      },
      {
        ok: serviceAreas.length > 0,
        label: 'Service areas',
        note: serviceAreas.length ? `${serviceAreas.length} configured` : 'None configured',
      },
    ]
    : [];
  const readyCount = checklist.filter((c) => c.ok).length;

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'documents', label: 'Documents', count: documents.length },
    { key: 'banking', label: 'Banking', count: bankAccounts.length + securityCheques.length },
    { key: 'coverage', label: 'Coverage', count: serviceAreas.length },
    { key: 'history', label: 'History', count: history.length },
  ];

  const modalTitles = {
    approve: 'Approve Vendor KYC',
    correction: 'Request KYC Corrections',
    reject: 'Reject Vendor KYC',
    suspend: 'Suspend Vendor',
    activate: 'Activate Vendor',
  };

  const pendingDocRemarks = Object.values(perDocReasons).filter((v) => v?.trim()).length;

  return (
    <AdminLayout title="Vendor KYC Review">
      <div className="admin-page">
        <nav className="admin-breadcrumb" aria-label="Breadcrumb">
          <button type="button" className="admin-breadcrumb__link" onClick={() => navigate('/admin/vendors')}>
            <ChevronLeft /> Vendors
          </button>
          <span aria-hidden="true">/</span>
          <span>{vendor?.company_name || `#${id}`}</span>
        </nav>

        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>{vendor?.company_name || `Vendor #${id}`}</h2>
            {vendor && <StatusBadge status={vendor.kyc_status} />}
          </div>
        </div>

        {vendor && (closedState ? (
          <div className="admin-closed" role="status">
            {status === 'suspended'
              ? <>This vendor is <strong>suspended</strong>. Activate the vendor to restore access.</>
              : <>This vendor's KYC was <strong>rejected</strong>.</>}
          </div>
        ) : (
          <ol className="admin-stepper" aria-label="KYC progress">
            {STAGES.map((st, i) => {
              const done = stageIdx != null && i < stageIdx;
              const current = i === stageIdx;
              const flagged = current && status === 'correction_requested';
              return (
                <li
                  key={st.key}
                  className={`admin-step${done ? ' is-done' : ''}${current ? ' is-current' : ''}${flagged ? ' is-flagged' : ''}`}
                  aria-current={current ? 'step' : undefined}
                >
                  <span className="admin-step__dot">{done ? <CheckIcon /> : i + 1}</span>
                  <span className="admin-step__label">
                    {st.label}
                    {flagged && <small>Correction requested</small>}
                  </span>
                </li>
              );
            })}
          </ol>
        ))}

        {loading && <p className="admin-loading">Loading vendor details...</p>}
        {error && <div className="admin-error" role="alert">{error}</div>}

        {!loading && vendor && (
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

              {/* ---------- Overview ---------- */}
              {tab === 'overview' && (
                <>
                  {vendor.kyc_remarks && (
                    <section className="admin-section admin-section--warn">
                      <h3 className="admin-section__title">Latest remarks</h3>
                      <p className="admin-muted" style={{ color: 'var(--ap-text)' }}>{vendor.kyc_remarks}</p>
                    </section>
                  )}

                  <section className="admin-section">
                    <h3 className="admin-section__title">Company</h3>
                    <div className="admin-customer">
                      {vendor.logo_path ? (
                        <AuthImage
                          src={getUploadUrl(vendor.logo_path)}
                          alt="Company Logo"
                          style={{ width: '56px', height: '56px', borderRadius: '12px', objectFit: 'cover', border: '1px solid #F0F1F3', background: '#fff' }}
                        />
                      ) : (
                        <span className="admin-customer__avatar" aria-hidden="true">{initialsOf(vendor.company_name)}</span>
                      )}
                      <div className="admin-customer__info">
                        <strong>{vendor.company_name || 'Unnamed Vendor'}</strong>
                        <div className="admin-customer__links">
                          {vendor.phone ? <a href={`tel:${vendor.phone}`}>{vendor.phone}</a> : <span>No phone</span>}
                          {vendor.business_email ? <a href={`mailto:${vendor.business_email}`}>{vendor.business_email}</a> : <span>No email</span>}
                        </div>
                      </div>
                    </div>
                  </section>

                  <section className="admin-section">
                    <h3 className="admin-section__title">Business details</h3>
                    <dl className="admin-dl">
                      <Field label="Business Type"><span className="admin-cap">{vendor.vendor_type || '—'}</span></Field>
                      <Field label="GST Number">{vendor.gst_number || '—'}</Field>
                      <Field label="PAN Number">{vendor.pan_number || '—'}</Field>
                      <Field label="Experience">{vendor.experience_years ?? 0} yrs</Field>
                      <Field label="Address">{vendor.address || '—'}</Field>
                      <Field label="City / State">{[vendor.city, vendor.state, vendor.pincode].filter(Boolean).join(', ') || '—'}</Field>
                      <Field label="Submitted At">{vendor.kyc_submitted_at ? new Date(vendor.kyc_submitted_at).toLocaleString() : '—'}</Field>
                    </dl>
                    {Array.isArray(vendor.servicesOffered) && vendor.servicesOffered.length > 0 && (
                      <div className="admin-tags-block">
                        <span className="admin-dl__label">Services offered</span>
                        <div className="admin-tags">
                          {vendor.servicesOffered.map((svc) => (
                            <span key={svc} className="admin-tag">{svc}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                </>
              )}

              {/* ---------- Documents ---------- */}
              {tab === 'documents' && (
                <section className="admin-section">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: documents.length === 0 ? 0 : 8 }}>
                    <h3 className="admin-section__title" style={{ marginBottom: 0 }}>
                      KYC &amp; Profile Documents ({documents.length})
                    </h3>
                    {documents.length > 0 && (
                      <button
                        type="button"
                        className="admin-btn-secondary admin-btn-sm"
                        onClick={async () => {
                          let failed = 0;
                          for (const doc of documents) {
                            try {
                              const url = getUploadUrl(doc.file_path);
                              const blobUrl = await fetchAuthorizedFileUrl(url);
                              const link = document.createElement('a');
                              link.href = blobUrl;
                              link.download = doc.original_name || doc.file_name || `${humanize(doc.doc_type) || 'document'}`;
                              document.body.appendChild(link);
                              link.click();
                              document.body.removeChild(link);
                            } catch {
                              failed += 1;
                            }
                          }
                          if (failed > 0) {
                            setToast({ message: `Failed to download ${failed} document(s)`, type: 'error' });
                          }
                        }}
                      >
                        Download All
                      </button>
                    )}
                  </div>
                  {documents.length === 0 ? (
                    <p className="admin-muted">No documents uploaded yet.</p>
                  ) : (
                    <>
                      <p className="admin-muted" style={{ marginBottom: 14 }}>
                        Remarks typed under a document are sent with <strong>Request corrections</strong> or <strong>Reject KYC</strong>.
                      </p>
                      <div className="admin-files">
                        {documents.map((doc) => {
                          const url = getUploadUrl(doc.file_path);
                          return (
                            <div key={doc.id} className="admin-file">
                              <div className="admin-file__head">
                                <strong>{humanize(doc.doc_type)}</strong>
                                <StatusBadge status={doc.review_status} />
                              </div>

                              {isImageFile(doc) ? (
                                <AuthImage
                                  src={url}
                                  alt={doc.original_name || doc.doc_type}
                                  onClick={() => setPreviewDoc({ ...doc, url })}
                                  style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '8px', cursor: 'pointer' }}
                                />
                              ) : (
                                <div className="admin-file__doc">
                                  <FileIcon />
                                  <span>{doc.original_name || 'Document'}</span>
                                </div>
                              )}

                              <div className="admin-file__name">
                                {doc.original_name || doc.file_path}
                                {doc.size_bytes ? ` (${Math.max(1, Math.round(doc.size_bytes / 1024))} KB)` : ''}
                              </div>

                              {doc.review_remarks && (
                                <div className="admin-remark">Remark: {doc.review_remarks}</div>
                              )}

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
                                      setToast({ message: err.message || 'Unable to open document', type: 'error' });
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
                                      link.download = doc.original_name || doc.file_name || `${humanize(doc.doc_type) || 'document'}`;
                                      document.body.appendChild(link);
                                      link.click();
                                      document.body.removeChild(link);
                                    } catch (err) {
                                      setToast({ message: err.message || 'Unable to download document', type: 'error' });
                                    }
                                  }}
                                >
                                  Download
                                </button>
                              </div>

                              <input
                                type="text"
                                className="admin-input admin-input--compact"
                                placeholder="Per-doc correction remark (optional)"
                                aria-label={`Correction remark for ${humanize(doc.doc_type)}`}
                                value={perDocReasons[doc.id] || ''}
                                onChange={(e) => setPerDocReasons((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </section>
              )}

              {/* ---------- Banking ---------- */}
              {tab === 'banking' && (
                <>
                  <section className="admin-section">
                    <h3 className="admin-section__title">Bank Accounts ({bankAccounts.length})</h3>
                    {bankAccounts.length === 0 ? (
                      <p className="admin-muted">No bank accounts added.</p>
                    ) : (
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Account Holder</th>
                              <th>Account Number</th>
                              <th>IFSC</th>
                              <th>Bank Name</th>
                              <th>Primary</th>
                            </tr>
                          </thead>
                          <tbody>
                            {bankAccounts.map((b) => (
                              <tr key={b.id}>
                                <td>{b.account_holder}</td>
                                <td>{b.account_number}</td>
                                <td>{b.ifsc}</td>
                                <td>{b.bank_name}</td>
                                <td>{b.is_primary ? <StatusBadge status="active" /> : 'No'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                  <section className="admin-section">
                    <h3 className="admin-section__title">Security Cheques ({securityCheques.length})</h3>
                    {securityCheques.length === 0 ? (
                      <p className="admin-muted">No security cheque records found.</p>
                    ) : (
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Cheque #</th>
                              <th>Bank</th>
                              <th>Amount</th>
                              <th>Status</th>
                              <th>Created</th>
                            </tr>
                          </thead>
                          <tbody>
                            {securityCheques.map((c) => (
                              <tr key={c.id}>
                                <td>{c.cheque_number}</td>
                                <td>{c.bank_name || '—'}</td>
                                <td>{c.amount ? `₹${c.amount}` : '—'}</td>
                                <td><StatusBadge status={c.status} /></td>
                                <td>{new Date(c.created_at).toLocaleDateString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                </>
              )}

              {/* ---------- Coverage ---------- */}
              {tab === 'coverage' && (
                <>
                  <section className="admin-section">
                    <h3 className="admin-section__title">Service Areas ({serviceAreas.length})</h3>
                    {serviceAreas.length === 0 ? (
                      <p className="admin-muted">No service areas configured.</p>
                    ) : (
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>State</th>
                              <th>City</th>
                              <th>Pincode</th>
                              <th>Radius (km)</th>
                              <th>Capacity (kW)</th>
                              <th>Financing</th>
                            </tr>
                          </thead>
                          <tbody>
                            {serviceAreas.map((a) => (
                              <tr key={a.id}>
                                <td>{a.state || '—'}</td>
                                <td>{a.city || 'Whole State'}</td>
                                <td>{a.pincode || '—'}</td>
                                <td>{a.radius_km ?? '—'}</td>
                                <td>{a.min_kw || a.max_kw ? `${a.min_kw || 0} - ${a.max_kw || '∞'}` : '—'}</td>
                                <td>{a.offers_financing ? 'Yes' : 'No'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                  <section className="admin-section">
                    <h3 className="admin-section__title">Brands Offered ({brands.length})</h3>
                    {brands.length === 0 ? (
                      <p className="admin-muted">No brands listed.</p>
                    ) : (
                      <div className="admin-tags">
                        {brands.map((br, i) => (
                          <span key={br.id ?? i} className="admin-tag">
                            <small>{br.brand_type}</small> {br.brand_name}
                          </span>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}

              {/* ---------- History ---------- */}
              {tab === 'history' && (
                <section className="admin-section">
                  <h3 className="admin-section__title">KYC Activity History ({history.length})</h3>
                  {history.length === 0 ? (
                    <p className="admin-muted">No KYC status history recorded yet.</p>
                  ) : (
                    <ol className="admin-timeline">
                      {history.map((h) => (
                        <li key={h.id} className="admin-timeline__item">
                          <span className="admin-timeline__dot" aria-hidden="true" />
                          <div className="admin-timeline__top">
                            <strong>{humanize(h.to_status)}</strong>
                            <time>{new Date(h.created_at).toLocaleString()}</time>
                          </div>
                          <div className="admin-cell-sub">
                            {h.from_status || '—'} → <strong>{h.to_status}</strong>
                            {' • '}
                            {h.actor_name || h.actor_email || (h.changed_by ? `Admin #${h.changed_by}` : 'System')}
                          </div>
                          {h.remarks && <p className="admin-timeline__desc">{h.remarks}</p>}
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              )}
            </div>

            <aside className="admin-detail__aside">
              <section className="admin-section">
                <h3 className="admin-section__title">Actions</h3>
                <div className="admin-action-stack">
                  {status === 'submitted' && (
                    <button type="button" className="admin-btn-secondary" disabled={submitting} onClick={handleStartReview}>
                      Start review
                    </button>
                  )}
                  {status !== 'approved' && status !== 'suspended' && (
                    <button type="button" className="admin-btn-primary" onClick={() => openModal('approve')}>
                      Approve KYC
                    </button>
                  )}
                  {status !== 'suspended' && (
                    <>
                      <button type="button" className="admin-btn-warn" onClick={() => openModal('correction')}>
                        Request corrections
                      </button>
                      <div className="admin-action-split">
                        <button type="button" className="admin-btn-danger" onClick={() => openModal('reject')}>
                          Reject KYC
                        </button>
                        <button type="button" className="admin-btn-danger-outline" onClick={() => openModal('suspend')}>
                          Suspend
                        </button>
                      </div>
                    </>
                  )}
                  {status === 'suspended' && (
                    <button type="button" className="admin-btn-primary" onClick={() => openModal('activate')}>
                      Activate vendor
                    </button>
                  )}
                </div>
              </section>

              <section className="admin-section">
                <div className="admin-section__head">
                  <h3>KYC checklist</h3>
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

              <section className="admin-section">
                <h3 className="admin-section__title">Summary</h3>
                <dl className="admin-facts">
                  <div><dt>Business type</dt><dd className="admin-cap">{vendor.vendor_type || '—'}</dd></div>
                  <div><dt>Location</dt><dd>{[vendor.city, vendor.state].filter(Boolean).join(', ') || '—'}</dd></div>
                  <div><dt>Experience</dt><dd>{vendor.experience_years ?? 0} yrs</dd></div>
                  <div><dt>Documents</dt><dd>{documents.length}</dd></div>
                  <div>
                    <dt>Submitted</dt>
                    <dd>{vendor.kyc_submitted_at ? new Date(vendor.kyc_submitted_at).toLocaleDateString() : '—'}</dd>
                  </div>
                </dl>
              </section>
            </aside>
          </div>
        )}

        {/* Document Preview Modal */}
        {previewDoc && (
          <div className="admin-modal-overlay" onClick={() => setPreviewDoc(null)}>
            <div className="admin-modal admin-modal--wide" onClick={(e) => e.stopPropagation()}>
              <div className="admin-modal__head">
                <strong>{previewDoc.original_name || previewDoc.doc_type}</strong>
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
                  <AuthImage src={previewDoc.url} alt={previewDoc.original_name} style={{ maxWidth: '100%', maxHeight: '72vh' }} />
                ) : (
                  <AuthFrame src={previewDoc.url} title={previewDoc.original_name} style={{ width: '100%', height: '72vh', border: 'none' }} />
                )}
              </div>
            </div>
          </div>
        )}

        {/* Action Remarks Modal */}
        {actionModal && (
          <div className="admin-modal-overlay" onClick={() => setActionModal(null)}>
            <form
              className="admin-modal"
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleConfirmAction}
            >
              <h3 className="admin-modal__title">{modalTitles[actionModal.type]}</h3>

              <div className="admin-form-group">
                <label htmlFor="action-note">
                  {actionModal.type === 'correction' || actionModal.type === 'reject'
                    ? 'Reason (Required)'
                    : 'Remarks / Reason (Optional)'}
                </label>
                <textarea
                  id="action-note"
                  rows="3"
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  required={actionModal.type === 'correction' || actionModal.type === 'reject'}
                  placeholder="Enter remarks..."
                />
              </div>

              {(actionModal.type === 'correction' || actionModal.type === 'reject') && pendingDocRemarks > 0 && (
                <p className="admin-remark">
                  {pendingDocRemarks} per-document remark(s) will also be submitted.
                </p>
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