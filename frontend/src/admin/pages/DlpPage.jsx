import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import {
  getAdminDlpRequests,
  getAdminEscalatedDlpRequests,
  markAdminDlpGenuine,
  markAdminDlpFraud,
  getAdminFileUrl,
} from '../../api/admin.js';
import { fetchAuthorizedFileUrl } from '../../api/client.js';
import '../styles/AdminPage.css';

const QUICK_STATUS = [
  { value: '', label: 'All Requests' },
  { value: 'escalated', label: 'Escalated' },
  { value: 'raised', label: 'Raised' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'vendor_responded', label: 'Vendor Responded' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'fraud_denied', label: 'Fraud Denied' },
];

const BLOCK_TARGETS = [
  { value: 'customer', label: 'Block Customer Account & DLP' },
  { value: 'vendor', label: 'Suspend Vendor Account & KYC' },
  { value: 'none', label: 'Deny Request Only (No Account Block)' },
];

export default function DlpPage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('escalated');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [genuineNote, setGenuineNote] = useState('');
  const [genuineAction, setGenuineAction] = useState('push_to_vendor');
  const [fraudBlock, setFraudBlock] = useState('customer');
  const [fraudReason, setFraudReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = status === 'escalated'
        ? await getAdminEscalatedDlpRequests({ page, limit: 15 })
        : await getAdminDlpRequests({ status, page, limit: 15 });
      setItems(res?.items || []);
      setPagination(res?.pagination || { page: 1, limit: 15, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load DLP requests');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openModal = (row) => {
    setSelected(row);
    setGenuineNote('');
    setGenuineAction('push_to_vendor');
    setFraudBlock('customer');
    setFraudReason('');
  };

  const handleGenuine = async () => {
    if (!selected || busy) return;
    try {
      setBusy(true);
      await markAdminDlpGenuine(selected.id, {
        action: genuineAction,
        note: genuineNote.trim() || undefined,
      });
      setToast({ message: `DLP ${selected.requestCode} marked genuine.`, type: 'success' });
      setSelected(null);
      await loadData();
    } catch (err) {
      setToast({ message: err.message || 'Action failed', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleFraud = async () => {
    if (!selected || busy) return;
    if (!fraudReason.trim() || fraudReason.trim().length < 2) {
      setToast({ message: 'Please provide a fraud reason.', type: 'error' });
      return;
    }
    try {
      setBusy(true);
      await markAdminDlpFraud(selected.id, {
        block: fraudBlock,
        reason: fraudReason.trim(),
      });
      setToast({ message: `DLP ${selected.requestCode} denied as fraudulent.`, type: 'success' });
      setSelected(null);
      await loadData();
    } catch (err) {
      setToast({ message: err.message || 'Action failed', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const openEvidence = async (att) => {
    if (!att?.filePath) return;
    try {
      const url = await fetchAuthorizedFileUrl(getAdminFileUrl(att.filePath));
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      setToast({ message: err.message || 'Unable to open file', type: 'error' });
    }
  };

  const columns = [
    {
      key: 'requestCode',
      label: 'DLP Request',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">{val} · {row.reason}</div>
          <div className="admin-cell-sub">{row.projectCode} · {row.projectName}</div>
        </div>
      ),
    },
    {
      key: 'customerName',
      label: 'Customer',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">{val || 'Customer'}</div>
          <div className="admin-cell-sub">{row.customerPhone || '—'}</div>
        </div>
      ),
    },
    {
      key: 'vendor',
      label: 'Vendor',
      render: (val) => val || '—',
    },
    {
      key: 'timeLeft',
      label: 'SLA / Deadline',
      render: (val, row) => (
        <span style={{ color: val === 'Overdue' || row.status === 'escalated' ? 'var(--ap-danger)' : undefined, fontWeight: 600 }}>
          {val || (row.isClosed ? 'Closed' : '—')}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'actions',
      label: 'Review',
      render: (_val, row) => (
        <button type="button" className="admin-btn-secondary" onClick={() => openModal(row)}>
          Inspect
        </button>
      ),
    },
  ];

  return (
    <AdminLayout title="DLP Monitoring">
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <h2>Defect Liability Period (DLP) Monitoring</h2>
            <p className="admin-muted">
              Review escalated DLP service requests, push genuine claims to the vendor, or block fraudulent accounts.
            </p>
          </div>
        </div>

        <div className="admin-chips" role="group" aria-label="DLP status filter">
          {QUICK_STATUS.map((o) => (
            <button
              key={o.value || 'all'}
              type="button"
              className={`admin-chip${status === o.value ? ' is-active' : ''}`}
              onClick={() => { setStatus(o.value); setPage(1); }}
            >
              {o.label}
            </button>
          ))}
        </div>

        {error && <div className="admin-error" role="alert">{error}</div>}

        <DataTable
          columns={columns}
          data={items}
          loading={loading}
          search={false}
          emptyMessage="No DLP requests found in this queue."
          pagination={pagination}
          onPageChange={(next) => setPage(next)}
        />

        {selected && (
          <div className="admin-modal-overlay" onClick={() => setSelected(null)} role="presentation">
            <div
              className="admin-modal admin-modal--wide"
              style={{ maxWidth: '660px' }}
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="admin-modal__head">
                <strong>DLP Review · {selected.requestCode}</strong>
                <button
                  type="button"
                  className="admin-icon-btn"
                  aria-label="Close DLP review"
                  onClick={() => setSelected(null)}
                >
                  ✕
                </button>
              </div>
              <div className="admin-modal__body admin-modal__body--left" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <section className="admin-section" style={{ marginBottom: 0 }}>
                  <h3 className="admin-section__title">Request Overview</h3>
                  <dl className="admin-dl">
                    <div className="admin-dl__item">
                      <dt className="admin-dl__label">Project</dt>
                      <dd className="admin-dl__value">{selected.projectCode} — {selected.projectName}</dd>
                    </div>
                    <div className="admin-dl__item">
                      <dt className="admin-dl__label">Customer</dt>
                      <dd className="admin-dl__value">{selected.customerName} ({selected.customerPhone}) · {selected.customerStatus}</dd>
                    </div>
                    <div className="admin-dl__item">
                      <dt className="admin-dl__label">Vendor</dt>
                      <dd className="admin-dl__value">{selected.vendor} · KYC: {selected.vendorKycStatus}</dd>
                    </div>
                    <div className="admin-dl__item">
                      <dt className="admin-dl__label">Reason</dt>
                      <dd className="admin-dl__value">{selected.reason}</dd>
                    </div>
                  </dl>
                  <div className="admin-callout" style={{ marginTop: '10px', marginBottom: 0 }}>
                    <strong>Description:</strong> {selected.description}
                  </div>
                  {selected.vendorResponse && (
                    <div className="admin-callout" style={{ marginTop: '8px', marginBottom: 0 }}>
                      <strong>Vendor Response:</strong> {selected.vendorResponse}
                    </div>
                  )}
                  {selected.adminNote && (
                    <div className="admin-callout" style={{ marginTop: '8px', marginBottom: 0 }}>
                      <strong>Admin Note:</strong> {selected.adminNote}
                    </div>
                  )}
                </section>

                {(selected.evidence || []).length > 0 && (
                  <section className="admin-section" style={{ marginBottom: 0 }}>
                    <h3 className="admin-section__title">Attachments ({selected.evidence.length})</h3>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {selected.evidence.map((att) => (
                        <button
                          key={att.id}
                          type="button"
                          className="admin-btn-secondary admin-btn-sm"
                          onClick={() => openEvidence(att)}
                        >
                          {att.name} ({att.uploadedByRole})
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {!selected.isClosed && (
                  <>
                    <section className="admin-section" style={{ marginBottom: 0, borderColor: '#A7F3D0' }}>
                      <h3 className="admin-section__title">Genuine Claim Action</h3>
                      <div className="admin-form-group">
                        <CustomDropdown
                          label="Action"
                          value={genuineAction}
                          onChange={(v) => setGenuineAction(v?.value || v)}
                          options={[
                            { value: 'push_to_vendor', label: 'Push back to Original Vendor (Reset SLA)' },
                            { value: 'resolve', label: 'Mark Genuine & Resolve Directly' },
                          ]}
                        />
                      </div>
                      <div className="admin-form-group">
                        <label htmlFor="dlp-genuine-note">Note (optional)</label>
                        <input
                          id="dlp-genuine-note"
                          type="text"
                          className="admin-input"
                          placeholder="Optional instruction or resolution note..."
                          value={genuineNote}
                          onChange={(e) => setGenuineNote(e.target.value)}
                        />
                      </div>
                      <div className="admin-modal__actions">
                        <button
                          type="button"
                          className="admin-btn-primary"
                          disabled={busy}
                          onClick={handleGenuine}
                        >
                          {busy ? 'Processing...' : 'Approve Genuine Claim'}
                        </button>
                      </div>
                    </section>

                    <section className="admin-section admin-section--warn" style={{ marginBottom: 0, borderColor: '#FECACA' }}>
                      <h3 className="admin-section__title" style={{ color: 'var(--ap-danger-dark)' }}>
                        Fraudulent Claim / Account Block
                      </h3>
                      <div className="admin-form-group">
                        <CustomDropdown
                          label="Block Target"
                          value={fraudBlock}
                          onChange={(v) => setFraudBlock(v?.value || v)}
                          options={BLOCK_TARGETS}
                        />
                      </div>
                      <div className="admin-form-group">
                        <label htmlFor="dlp-fraud-reason">Fraud Reason *</label>
                        <input
                          id="dlp-fraud-reason"
                          type="text"
                          className="admin-input"
                          placeholder="Fraud reason (required, logged in audit trail)..."
                          value={fraudReason}
                          onChange={(e) => setFraudReason(e.target.value)}
                        />
                      </div>
                      <div className="admin-modal__actions">
                        <button
                          type="button"
                          className="admin-btn-danger"
                          disabled={busy}
                          onClick={handleFraud}
                        >
                          {busy ? 'Processing...' : 'Deny as Fraud & Apply Block'}
                        </button>
                      </div>
                    </section>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
      </div>
    </AdminLayout>
  );
}
