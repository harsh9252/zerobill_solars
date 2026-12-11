import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import {
  getAdminPayments,
  getAdminPendingPayments,
  getAdminPaymentsSummary,
  verifyAdminPayment,
  rejectAdminPayment,
  createAdminRefund,
  getAdminInvoices,
  getAdminRefunds,
  getAdminFileUrl,
  getAdminInvoicePdfUrl,
} from '../../api/admin.js';
import { fetchAuthorizedFileUrl } from '../../api/client.js';
import '../styles/AdminPage.css';

const fmtINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'proof_submitted', label: 'Proof Submitted' },
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'failed', label: 'Failed / Rejected' },
  { value: 'refunded', label: 'Refunded' },
];

const METHOD_OPTIONS = [
  { value: '', label: 'All Methods' },
  { value: 'online', label: 'Online' },
  { value: 'offline', label: 'Offline' },
];

const FEE_TYPE_OPTIONS = [
  { value: '', label: 'All Fee Types' },
  { value: 'milestone', label: 'Milestone' },
  { value: 'bid_unlock', label: 'Bid Unlock' },
  { value: 'capacity_estimation', label: 'Capacity Estimation' },
  { value: 'landbank_access', label: 'Land Bank Access' },
  { value: 'ad_purchase', label: 'Ad Purchase' },
  { value: 'amc', label: 'AMC' },
  { value: 'other', label: 'Other' },
];

export default function PaymentsPage() {
  const [tab, setTab] = useState('proofs'); // proofs | all | invoices | refunds
  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');
  const [feeType, setFeeType] = useState('');
  const [projectCode, setProjectCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const [busyId, setBusyId] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [refundModal, setRefundModal] = useState(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const sum = await getAdminPaymentsSummary().catch(() => null);
      setSummary(sum);

      let res;
      if (tab === 'proofs') {
        res = await getAdminPendingPayments({ projectCode, feeType, page, limit: 15 });
      } else if (tab === 'all') {
        res = await getAdminPayments({ status, method, feeType, projectCode, page, limit: 15 });
      } else if (tab === 'invoices') {
        res = await getAdminInvoices({ projectCode, page, limit: 15 });
      } else {
        res = await getAdminRefunds({ page, limit: 15 });
      }

      setItems(res?.items || []);
      setPagination(res?.pagination || { page: 1, limit: 15, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load finance data');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [tab, status, method, feeType, projectCode, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleVerify = async (row) => {
    try {
      setBusyId(row.id);
      await verifyAdminPayment(row.id);
      setToast({ message: `Payment #${row.id} verified and settled to vendor pending wallet.`, type: 'success' });
      await loadData();
    } catch (err) {
      setToast({ message: err.message || 'Failed to verify payment', type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectModal || !rejectReason.trim()) return;
    try {
      setBusyId(rejectModal.id);
      await rejectAdminPayment(rejectModal.id, rejectReason.trim());
      setToast({ message: `Payment #${rejectModal.id} rejected.`, type: 'success' });
      setRejectModal(null);
      setRejectReason('');
      await loadData();
    } catch (err) {
      setToast({ message: err.message || 'Failed to reject payment', type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handleRefundSubmit = async (e) => {
    e.preventDefault();
    if (!refundModal || !refundReason.trim()) return;
    try {
      setBusyId(refundModal.id);
      await createAdminRefund({
        paymentId: refundModal.id,
        amount: refundAmount ? Number(refundAmount) : undefined,
        reason: refundReason.trim(),
      });
      setToast({ message: `Refund processed for Payment #${refundModal.id}.`, type: 'success' });
      setRefundModal(null);
      setRefundAmount('');
      setRefundReason('');
      await loadData();
    } catch (err) {
      setToast({ message: err.message || 'Failed to process refund', type: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const openAuthorizedFile = async (url, filename) => {
    try {
      const blobUrl = await fetchAuthorizedFileUrl(url);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.target = '_blank';
      if (filename) a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);
    } catch (err) {
      setToast({ message: err.message || 'Unable to open file', type: 'error' });
    }
  };

  const paymentColumns = [
    {
      key: 'id',
      label: 'Payment & Project',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">
            #{val} · {row.projectCode || String(row.feeType || '').replace(/_/g, ' ').toUpperCase()}
          </div>
          <div className="admin-cell-sub">
            {row.milestoneTitle || row.projectTitle || row.feeType}
          </div>
        </div>
      ),
    },
    {
      key: 'payerName',
      label: 'Payer',
      render: (val, row) => (
        <div>
          <div>{val || 'User'}</div>
          <div className="admin-cell-sub">{row.payerPhone || ''}</div>
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      render: (val, row) => (
        <div>
          <strong>{fmtINR(val)}</strong>
          <div className="admin-cell-sub">
            {String(row.method || '').toUpperCase()}
            {row.utrReference ? ` • UTR: ${row.utrReference}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'createdAt',
      label: 'Date',
      render: (val) => (val ? new Date(val).toLocaleString() : '—'),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_val, row) => (
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {row.proofFilePath && (
            <button
              type="button"
              className="admin-btn-outline admin-btn-sm"
              onClick={() => openAuthorizedFile(getAdminFileUrl(row.proofFilePath))}
            >
              Proof
            </button>
          )}
          {['proof_submitted', 'pending'].includes(row.status) && (
            <>
              <button
                type="button"
                className="admin-btn-primary admin-btn-sm"
                disabled={busyId === row.id}
                onClick={() => handleVerify(row)}
              >
                Verify
              </button>
              <button
                type="button"
                className="admin-btn-warn admin-btn-sm"
                disabled={busyId === row.id}
                onClick={() => {
                  setRejectModal(row);
                  setRejectReason('');
                }}
              >
                Reject
              </button>
            </>
          )}
          {row.status === 'verified' && (
            <button
              type="button"
              className="admin-btn-secondary admin-btn-sm"
              onClick={() => {
                setRefundModal(row);
                setRefundAmount(String(Math.max(0, Number(row.amount) - Number(row.refundedAmount || 0))));
                setRefundReason('');
              }}
            >
              Refund
            </button>
          )}
          {row.invoiceId && (
            <button
              type="button"
              className="admin-btn-outline admin-btn-sm"
              onClick={() => openAuthorizedFile(getAdminInvoicePdfUrl(row.invoiceId), `${row.invoiceNo}.pdf`)}
            >
              PDF
            </button>
          )}
        </div>
      ),
    },
  ];

  const invoiceColumns = [
    { key: 'invoiceNo', label: 'Invoice No', render: (v) => <strong>{v}</strong> },
    { key: 'invoiceType', label: 'Type', render: (v) => <span className="admin-cap">{String(v).replace(/_/g, ' ')}</span> },
    { key: 'projectCode', label: 'Project', render: (v) => v || 'Non-Project' },
    { key: 'billedToName', label: 'Billed To' },
    { key: 'subtotal', label: 'Subtotal', render: (v) => fmtINR(v) },
    { key: 'gstAmount', label: 'GST', render: (v, r) => `${fmtINR(v)} (${r.gstPercent}%)` },
    { key: 'total', label: 'Total', render: (v) => <strong>{fmtINR(v)}</strong> },
    {
      key: 'pdf',
      label: 'PDF',
      render: (_v, row) => (
        <button
          type="button"
          className="admin-btn-outline admin-btn-sm"
          onClick={() => openAuthorizedFile(getAdminInvoicePdfUrl(row.id), `${row.invoiceNo}.pdf`)}
        >
          Download PDF
        </button>
      ),
    },
  ];

  const refundColumns = [
    { key: 'id', label: 'Refund #', render: (v) => <strong>#{v}</strong> },
    { key: 'paymentId', label: 'Payment', render: (v, r) => `#${v} (${r.projectCode || r.feeType})` },
    { key: 'payerName', label: 'Customer', render: (v, r) => `${v || 'User'} (${r.payerPhone || ''})` },
    { key: 'refundAmount', label: 'Refunded', render: (v) => <strong>{fmtINR(v)}</strong> },
    { key: 'reason', label: 'Reason' },
    { key: 'status', label: 'Status', render: (v) => <StatusBadge status={v} /> },
    { key: 'processedAt', label: 'Processed', render: (v) => (v ? new Date(v).toLocaleString() : '—') },
  ];

  return (
    <AdminLayout title="Payments & Proofs">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Finance · Payments, Proofs, Invoices &amp; Refunds</h2>
            {summary && (
              <span className="admin-pill admin-pill--lg">
                {summary.proofSubmittedCount || 0} Proofs Pending
              </span>
            )}
          </div>
          <button type="button" className="admin-btn-secondary" onClick={loadData} disabled={loading}>
            Refresh
          </button>
        </div>

        <div className="admin-chips">
          {[
            { key: 'proofs', label: `Proofs Queue (${summary?.proofSubmittedCount || 0})` },
            { key: 'all', label: 'All Payments (Online / Offline)' },
            { key: 'invoices', label: 'Invoices' },
            { key: 'refunds', label: 'Refunds' },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              className={`admin-chip${tab === t.key ? ' is-active' : ''}`}
              onClick={() => {
                setTab(t.key);
                setPage(1);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(tab === 'proofs' || tab === 'all' || tab === 'invoices') && (
          <div className="admin-filters">
            <input
              type="text"
              className="admin-input"
              placeholder="Filter Project Code (e.g. ZBE-00001)"
              value={projectCode}
              onChange={(e) => {
                setProjectCode(e.target.value);
                setPage(1);
              }}
            />
            {(tab === 'proofs' || tab === 'all') && (
              <CustomDropdown
                value={feeType}
                onChange={(v) => {
                  setFeeType(v);
                  setPage(1);
                }}
                options={FEE_TYPE_OPTIONS}
                placeholder="Fee Type"
              />
            )}
            {tab === 'all' && (
              <>
                <CustomDropdown
                  value={method}
                  onChange={(v) => {
                    setMethod(v);
                    setPage(1);
                  }}
                  options={METHOD_OPTIONS}
                  placeholder="Method"
                />
                <CustomDropdown
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={STATUS_OPTIONS}
                  placeholder="Status"
                />
              </>
            )}
          </div>
        )}

        <DataTable
          columns={
            tab === 'invoices'
              ? invoiceColumns
              : tab === 'refunds'
                ? refundColumns
                : paymentColumns
          }
          data={items}
          loading={loading}
          error={error}
          pagination={pagination}
          onPageChange={setPage}
          search={false}
          emptyMessage={`No ${tab} records found.`}
        />

        {rejectModal && (
          <div className="admin-modal-overlay" onClick={() => setRejectModal(null)}>
            <div className="admin-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
              <h3>Reject Offline Payment #{rejectModal.id}</h3>
              <form onSubmit={handleRejectSubmit}>
                <div className="admin-form-group">
                  <label>Rejection Reason *</label>
                  <textarea
                    rows={3}
                    required
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="e.g. UTR mismatch or unclear bank receipt"
                  />
                </div>
                <div className="admin-modal__actions">
                  <button type="button" className="admin-btn-secondary" onClick={() => setRejectModal(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="admin-btn-warn" disabled={busyId === rejectModal.id}>
                    Confirm Reject
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {refundModal && (
          <div className="admin-modal-overlay" onClick={() => setRefundModal(null)}>
            <div className="admin-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
              <h3>Issue Refund — Payment #{refundModal.id}</h3>
              <p className="admin-muted" style={{ marginBottom: 12 }}>
                Paid: {fmtINR(refundModal.amount)} • Previously Refunded: {fmtINR(refundModal.refundedAmount || 0)}
              </p>
              <form onSubmit={handleRefundSubmit}>
                <div className="admin-form-group">
                  <label>Refund Amount (INR)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={refundAmount}
                    onChange={(e) => setRefundAmount(e.target.value)}
                  />
                </div>
                <div className="admin-form-group">
                  <label>Refund Reason *</label>
                  <textarea
                    rows={3}
                    required
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    placeholder="Reason for refund..."
                  />
                </div>
                <div className="admin-modal__actions">
                  <button type="button" className="admin-btn-secondary" onClick={() => setRefundModal(null)}>
                    Cancel
                  </button>
                  <button type="submit" className="admin-btn-primary" disabled={busyId === refundModal.id}>
                    Process Refund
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
