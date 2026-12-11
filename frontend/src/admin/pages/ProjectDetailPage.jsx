import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import {
  getAdminProjectByCode,
  getAdminProjectAgreementUrl,
  reassignAdminProjectVendor,
} from '../../api/admin.js';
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

const REASON_OPTIONS = [
  { value: 'admin_decision', label: 'Admin Decision' },
  { value: 'vendor_cancelled', label: 'Vendor Cancelled' },
  { value: 'no_response', label: 'Vendor No Response' },
  { value: 'failed', label: 'Execution Failed / Delayed' },
];

function Field({ label, children }) {
  return (
    <div className="admin-dl__item">
      <dt className="admin-dl__label">{label}</dt>
      <dd className="admin-dl__value">{children}</dd>
    </div>
  );
}

export default function ProjectDetailPage() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const [downloadingAgreement, setDownloadingAgreement] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [reassignMode, setReassignMode] = useState('manual');
  const [selectedBidId, setSelectedBidId] = useState('');
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [reasonCode, setReasonCode] = useState('admin_decision');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadProject = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminProjectByCode(code);
      setDetail(data);
      if (data?.reassignmentMode === 'auto') {
        setReassignMode('auto');
      } else {
        setReassignMode('manual');
      }
    } catch (err) {
      setError(err.message || 'Failed to load project details');
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const handleDownloadAgreement = async () => {
    if (!detail?.projectCode || downloadingAgreement) return;
    try {
      setDownloadingAgreement(true);
      const blobUrl = await fetchAuthorizedFileUrl(getAdminProjectAgreementUrl(detail.projectCode));
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `${detail.projectCode}-agreement-v${detail.agreement?.version || 1}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch (err) {
      setToast({ message: err.message || 'Failed to download agreement PDF', type: 'error' });
    } finally {
      setDownloadingAgreement(false);
    }
  };

  const openReassignModal = () => {
    setReassignMode(detail?.reassignmentMode === 'auto' ? 'auto' : 'manual');
    setSelectedBidId('');
    setSelectedVendorId('');
    setReasonCode('admin_decision');
    setRemarks('');
    setReassignOpen(true);
  };

  const handleSubmitReassign = async (e) => {
    e.preventDefault();
    if (!detail) return;
    if (!remarks.trim() && !reasonCode) {
      setToast({ message: 'Please provide a reason for vendor reassignment.', type: 'error' });
      return;
    }

    const payload = {
      reason: reasonCode,
      remarks: remarks.trim() || undefined,
    };

    if (reassignMode === 'auto') {
      payload.autoPick = true;
    } else {
      if (selectedBidId) {
        payload.newBidId = Number(selectedBidId);
      } else if (selectedVendorId) {
        payload.newVendorId = Number(selectedVendorId);
      } else {
        setToast({ message: 'Select a replacement bid or vendor.', type: 'error' });
        return;
      }
    }

    try {
      setSubmitting(true);
      const updated = await reassignAdminProjectVendor(detail.projectCode, payload);
      setDetail(updated);
      setReassignOpen(false);
      setToast({
        message: `Vendor reassigned to ${updated?.vendor?.companyName || 'new vendor'}. All parties notified.`,
        type: 'success',
      });
    } catch (err) {
      setToast({ message: err.message || 'Failed to reassign vendor', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const canReassign = detail && !['completed', 'cancelled'].includes(detail.status);
  const bidOptions = (detail?.eligibleReplacementBids || []).map((b) => ({
    value: String(b.id),
    label: `${b.companyName} — ₹${Number(b.totalPrice).toLocaleString('en-IN')} (${b.status})`,
  }));
  const vendorOptions = (detail?.eligibleReplacementVendors || []).map((v) => ({
    value: String(v.id),
    label: `${v.companyName} (${[v.city, v.state].filter(Boolean).join(', ') || 'India'})`,
  }));

  return (
    <AdminLayout title={detail ? `Project ${detail.projectCode}` : 'Project Details'}>
      <div className="admin-page">
        <nav className="admin-breadcrumb" aria-label="Breadcrumb">
          <button
            type="button"
            className="admin-breadcrumb__link"
            onClick={() => navigate('/admin/projects')}
          >
            <ChevronLeft /> Projects
          </button>
          <span aria-hidden="true">/</span>
          <span>{code}</span>
        </nav>

        {loading && <p className="admin-loading">Loading project details…</p>}

        {!loading && (error || !detail) && (
          <>
            <div className="admin-error" role="alert">
              {error || 'Project not found'}
            </div>
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={() => navigate('/admin/projects')}
            >
              ← Back to Projects
            </button>
          </>
        )}

        {!loading && detail && (
          <>
            <div className="admin-page-header">
              <div className="admin-page-title">
                <h2>
                  {detail.projectCode} · {detail.title}
                </h2>
                <StatusBadge status={detail.status} />
                {detail.isDelayed && (
                  <span className="admin-pill admin-pill--lg admin-pill--danger">
                    DELAYED{detail.delayDays > 0 ? ` (${detail.delayDays} days)` : ''}
                  </span>
                )}
              </div>

              <div className="admin-header-actions">
                {detail.agreement && (
                  <button
                    type="button"
                    className="admin-btn-outline"
                    disabled={downloadingAgreement}
                    onClick={handleDownloadAgreement}
                  >
                    {downloadingAgreement
                      ? 'Downloading…'
                      : `Download Agreement (v${detail.agreement.version})`}
                  </button>
                )}
                {canReassign && (
                  <button
                    type="button"
                    className="admin-btn-primary"
                    onClick={openReassignModal}
                  >
                    Reassign Vendor
                  </button>
                )}
              </div>
            </div>

            <div className="admin-detail">
              {/* LEFT / MAIN COLUMN */}
              <div className="admin-detail__main">
                <section className="admin-section">
                  <div className="admin-section__head">
                    <h3 className="admin-section__title">Project &amp; Contract Specifications</h3>
                    <span className="admin-section__meta">
                      Mode: <strong>{detail.reassignmentMode || 'manual'}</strong>
                    </span>
                  </div>
                  <dl className="admin-dl">
                    <Field label="Project Code">{detail.projectCode}</Field>
                    <Field label="Requirement">{detail.requirementCode || `#${detail.requirementId}`}</Field>
                    <Field label="Property Type">
                      <span className="admin-cap">{detail.propertyType}</span>
                    </Field>
                    <Field label="Capacity">{detail.capacityKw ? `${detail.capacityKw} kW` : '—'}</Field>
                    <Field label="Total Contract Value">
                      ₹{Number(detail.totalAmount || 0).toLocaleString('en-IN')}
                    </Field>
                    <Field label="Platform Fee">
                      ₹{Number(detail.platformFee || 0).toLocaleString('en-IN')}
                    </Field>
                    <Field label="Panel Brand">{detail.panelBrand || '—'}</Field>
                    <Field label="Inverter Brand">{detail.inverterBrand || '—'}</Field>
                    <Field label="Cable Brand">{detail.cableBrand || '—'}</Field>
                    <Field label="Battery Make">{detail.batteryBrand || '—'}</Field>
                    <Field label="Warranty">{detail.warrantyYears ? `${detail.warrantyYears} Years` : '—'}</Field>
                    <Field label="Install Timeline">{detail.installWeeks ? `${detail.installWeeks} Weeks` : '—'}</Field>
                    <Field label="Expected Completion">
                      {detail.expectedCompletionAt
                        ? new Date(detail.expectedCompletionAt).toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—'}
                    </Field>
                    <Field label="Finalized On">
                      {detail.finalizedAt ? new Date(detail.finalizedAt).toLocaleString() : '—'}
                    </Field>
                  </dl>
                </section>

                <section className="admin-section">
                  <div className="admin-section__head">
                    <h3 className="admin-section__title">Payment Milestone Schedule</h3>
                    <span className="admin-section__meta">
                      {(detail.paymentSchedules || []).length} milestones
                    </span>
                  </div>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Milestone</th>
                          <th>Percent</th>
                          <th>Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(detail.paymentSchedules || []).map((ms) => (
                          <tr key={ms.id}>
                            <td>{ms.seq}</td>
                            <td>
                              <strong>{ms.title}</strong>
                            </td>
                            <td>{ms.percent}%</td>
                            <td>₹{Number(ms.amount || 0).toLocaleString('en-IN')}</td>
                            <td>
                              <StatusBadge status={ms.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="admin-section">
                  <div className="admin-section__head">
                    <h3 className="admin-section__title">Agreement Versions</h3>
                    <span className="admin-section__meta">
                      {(detail.agreements || []).length} version(s)
                    </span>
                  </div>
                  {(detail.agreements || []).length === 0 ? (
                    <p className="admin-muted">No agreement generated.</p>
                  ) : (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Version</th>
                            <th>Vendor Snapshot</th>
                            <th>Generated At</th>
                            <th>PDF</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detail.agreements.map((agr) => (
                            <tr key={agr.id}>
                              <td>
                                <strong>v{agr.version}</strong>
                              </td>
                              <td>{agr.termsSnapshot?.vendorName || detail.vendor?.companyName || '—'}</td>
                              <td>{agr.createdAt ? new Date(agr.createdAt).toLocaleString() : '—'}</td>
                              <td>
                                <button
                                  type="button"
                                  className="admin-btn-outline admin-btn-sm"
                                  onClick={handleDownloadAgreement}
                                >
                                  Download PDF
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="admin-section">
                  <div className="admin-section__head">
                    <h3 className="admin-section__title">Vendor Reassignment History</h3>
                    <span className="admin-section__meta">
                      {(detail.reassignmentHistory || []).length} record(s)
                    </span>
                  </div>
                  {(detail.reassignmentHistory || []).length === 0 ? (
                    <p className="admin-muted">No vendor reassignments recorded for this project.</p>
                  ) : (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>From Vendor</th>
                            <th>To Vendor</th>
                            <th>Mode</th>
                            <th>Reason &amp; Remarks</th>
                            <th>Admin</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detail.reassignmentHistory.map((vr) => (
                            <tr key={vr.id}>
                              <td>{vr.createdAt ? new Date(vr.createdAt).toLocaleString() : '—'}</td>
                              <td>{vr.fromVendorName || `#${vr.fromVendorId}`}</td>
                              <td>
                                <strong>{vr.toVendorName || `#${vr.toVendorId}`}</strong>
                              </td>
                              <td>
                                <span className="admin-pill">{String(vr.mode || 'manual').toUpperCase()}</span>
                              </td>
                              <td>
                                <div>{vr.reason}</div>
                                {vr.remarks && vr.remarks !== vr.reason && (
                                  <div className="admin-cell-sub">{vr.remarks}</div>
                                )}
                              </td>
                              <td>{vr.actorName || 'Admin'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>

              {/* RIGHT / ASIDE COLUMN */}
              <aside className="admin-detail__aside">
                <section className="admin-section">
                  <h3 className="admin-section__title">Assigned Vendor</h3>
                  <dl className="admin-facts">
                    <div>
                      <dt>Company</dt>
                      <dd>{detail.vendor?.companyName || '—'}</dd>
                    </div>
                    <div>
                      <dt>Location</dt>
                      <dd>{[detail.vendor?.city, detail.vendor?.state].filter(Boolean).join(', ') || '—'}</dd>
                    </div>
                    <div>
                      <dt>Phone</dt>
                      <dd>{detail.vendor?.phone || '—'}</dd>
                    </div>
                    <div>
                      <dt>Email</dt>
                      <dd>{detail.vendor?.businessEmail || '—'}</dd>
                    </div>
                    <div>
                      <dt>GST</dt>
                      <dd>{detail.vendor?.gstNumber || '—'}</dd>
                    </div>
                  </dl>
                </section>

                <section className="admin-section">
                  <h3 className="admin-section__title">Customer</h3>
                  <dl className="admin-facts">
                    <div>
                      <dt>Name</dt>
                      <dd>{detail.customer?.fullName || '—'}</dd>
                    </div>
                    <div>
                      <dt>Phone</dt>
                      <dd>{detail.customer?.phone || '—'}</dd>
                    </div>
                    <div>
                      <dt>Email</dt>
                      <dd>{detail.customer?.email || '—'}</dd>
                    </div>
                    <div>
                      <dt>Site Location</dt>
                      <dd>{[detail.city, detail.state].filter(Boolean).join(', ') || '—'}</dd>
                    </div>
                  </dl>
                </section>

                <section className="admin-section">
                  <h3 className="admin-section__title">Platform Fee Ledger</h3>
                  {(detail.feeLedger || []).length === 0 ? (
                    <p className="admin-muted">No ledger entries.</p>
                  ) : (
                    <dl className="admin-facts">
                      {detail.feeLedger.map((entry) => (
                        <div key={entry.id}>
                          <dt>
                            {entry.entryType} ({entry.capacityKw} kW × ₹{entry.ratePerKw})
                          </dt>
                          <dd>₹{Number(entry.amount || 0).toLocaleString('en-IN')}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </section>
              </aside>
            </div>
          </>
        )}

        {/* REASSIGN VENDOR MODAL */}
        {reassignOpen && detail && (
          <div className="admin-modal-overlay" onClick={() => !submitting && setReassignOpen(false)}>
            <div className="admin-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
              <div className="admin-modal__head" style={{ padding: '0 0 12px', marginBottom: 14 }}>
                <h3 style={{ margin: 0 }}>Reassign Vendor — {detail.projectCode}</h3>
                <button
                  type="button"
                  className="admin-icon-btn"
                  disabled={submitting}
                  onClick={() => setReassignOpen(false)}
                >
                  <CloseIcon />
                </button>
              </div>

              <form onSubmit={handleSubmitReassign}>
                <div className="admin-form-group">
                  <label>Reassignment Mode (Setting: {detail.reassignmentMode || 'manual'})</label>
                  <div className="admin-chips" style={{ marginBottom: 0 }}>
                    <button
                      type="button"
                      className={`admin-chip${reassignMode === 'manual' ? ' is-active' : ''}`}
                      onClick={() => setReassignMode('manual')}
                    >
                      Manual Selection
                    </button>
                    <button
                      type="button"
                      className={`admin-chip${reassignMode === 'auto' ? ' is-active' : ''}`}
                      onClick={() => setReassignMode('auto')}
                    >
                      Auto (Next-Best Bid)
                    </button>
                  </div>
                </div>

                {reassignMode === 'auto' ? (
                  <div className="admin-callout" style={{ marginBottom: 14 }}>
                    Automatically picks the next-best verified/shortlisted bid on requirement{' '}
                    <strong>{detail.requirementCode}</strong> (
                    {bidOptions.length > 0
                      ? `Next candidate: ${bidOptions[0].label}`
                      : 'No other verified bids available'}
                    ).
                  </div>
                ) : (
                  <>
                    <div className="admin-form-group">
                      <label>Select Replacement Bid (Recommended)</label>
                      <CustomDropdown
                        placeholder={
                          bidOptions.length > 0 ? 'Choose a competing bid...' : 'No other bids on this requirement'
                        }
                        value={selectedBidId}
                        onChange={(val) => {
                          setSelectedBidId(val);
                          if (val) setSelectedVendorId('');
                        }}
                        options={[{ value: '', label: 'Select competing bid...' }, ...bidOptions]}
                      />
                    </div>

                    <div className="admin-form-group">
                      <label>Or Assign Another Approved Vendor</label>
                      <CustomDropdown
                        placeholder="Choose an approved vendor..."
                        value={selectedVendorId}
                        onChange={(val) => {
                          setSelectedVendorId(val);
                          if (val) setSelectedBidId('');
                        }}
                        options={[{ value: '', label: 'Select approved vendor...' }, ...vendorOptions]}
                      />
                    </div>
                  </>
                )}

                <div className="admin-form-group">
                  <label>Reason Category</label>
                  <CustomDropdown
                    placeholder="Select reason"
                    value={reasonCode}
                    onChange={(val) => setReasonCode(val)}
                    options={REASON_OPTIONS}
                  />
                </div>

                <div className="admin-form-group">
                  <label>Remarks / Details *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Explain why the current vendor is being replaced..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                </div>

                <div className="admin-modal__actions">
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    disabled={submitting}
                    onClick={() => setReassignOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="admin-btn-primary" disabled={submitting}>
                    {submitting ? 'Reassigning…' : 'Confirm Reassignment'}
                  </button>
                </div>
              </form>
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
