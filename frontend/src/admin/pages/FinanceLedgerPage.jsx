import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { getAdminLedgerSummary } from '../../api/admin.js';
import '../styles/AdminPage.css';

const fmtINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function FinanceLedgerPage() {
  const [data, setData] = useState(null);
  const [projectCode, setProjectCode] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getAdminLedgerSummary({ projectCode, page, limit: 25 });
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load ledger & GST summary');
    } finally {
      setLoading(false);
    }
  }, [projectCode, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const rec = data?.reconciliation || {};
  const gst = data?.gstSummary || {};
  const feeSum = data?.platformFeeSummary || {};

  const columns = [
    { key: 'id', label: '#', render: (v) => `#${v}` },
    { key: 'projectCode', label: 'Project', render: (v, r) => <div><strong>{v}</strong><div className="admin-cell-sub">{r.projectTitle || ''}</div></div> },
    { key: 'entryType', label: 'Entry Type', render: (v) => <StatusBadge status={v === 'fee_collected' ? 'paid' : v === 'fee_reversed' ? 'failed' : 'pending'} /> },
    { key: 'capacityKw', label: 'Capacity', render: (v, r) => `${v} kW × ${fmtINR(r.ratePerKw)}/kW` },
    { key: 'amount', label: 'Amount', render: (v) => <strong>{fmtINR(v)}</strong> },
    { key: 'note', label: 'Note' },
    { key: 'createdAt', label: 'Recorded', render: (v) => (v ? new Date(v).toLocaleString() : '—') },
  ];

  return (
    <AdminLayout title="Platform Ledger & GST Summary">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Finance · Ledger Reconciliation &amp; GST Summary</h2>
            {data && (
              <span className={`admin-pill admin-pill--lg${rec.isReconciled ? '' : ' admin-pill--danger'}`}>
                {rec.isReconciled ? 'Reconciled' : `Diff: ${fmtINR(rec.reconcileDiff)}`}
              </span>
            )}
          </div>
          <button type="button" className="admin-btn-secondary" onClick={loadData} disabled={loading}>
            Refresh
          </button>
        </div>

        {error && <div className="admin-error">{error}</div>}

        {data && (
          <div className="admin-detail" style={{ marginBottom: 20 }}>
            <section className="admin-section">
              <div className="admin-section__head">
                <h3 className="admin-section__title">Escrow Reconciliation</h3>
                <span className="admin-section__meta">Customer Paid = Platform Fee + Settled + Pending</span>
              </div>
              <dl className="admin-facts">
                <div><dt>Customer Milestone Paid</dt><dd><strong>{fmtINR(rec.customerPaid)}</strong></dd></div>
                <div><dt>Platform Fee Allocated</dt><dd>{fmtINR(rec.platformFeeAllocated)}</dd></div>
                <div><dt>Vendor Settled (Released)</dt><dd style={{ color: '#007E3E' }}>{fmtINR(rec.vendorSettled)}</dd></div>
                <div><dt>Vendor Pending Release</dt><dd style={{ color: '#B45309' }}>{fmtINR(rec.vendorPending)}</dd></div>
                <div><dt>Reconcile Difference</dt><dd><strong>{fmtINR(rec.reconcileDiff)}</strong></dd></div>
                <div><dt>Total Refunded</dt><dd>{fmtINR(rec.totalRefunded)} ({rec.refundCount || 0} refunds)</dd></div>
              </dl>
            </section>

            <section className="admin-section">
              <div className="admin-section__head">
                <h3 className="admin-section__title">GST &amp; Platform Revenue ({gst.gstPercent || 0}% GST)</h3>
              </div>
              <dl className="admin-facts">
                <div><dt>Platform Fee Due (All Finalized)</dt><dd>{fmtINR(feeSum.feeDue)}</dd></div>
                <div><dt>Platform Fee Collected</dt><dd style={{ color: '#007E3E' }}>{fmtINR(feeSum.feeCollected)}</dd></div>
                <div><dt>Non-Project Fees Collected</dt><dd>{fmtINR(rec.nonProjectFeesCollected)}</dd></div>
                <div><dt>Platform Fee Invoices Taxable</dt><dd>{fmtINR(gst.platformRevenueTaxable)}</dd></div>
                <div><dt>Platform Fee Invoices GST</dt><dd>{fmtINR(gst.platformRevenueGst)}</dd></div>
                <div><dt>Customer Receipts GST Component</dt><dd>{fmtINR(gst.customerReceiptsGst)}</dd></div>
              </dl>
            </section>
          </div>
        )}

        {(data?.nonProjectByType || []).length > 0 && (
          <section className="admin-section" style={{ marginBottom: 20 }}>
            <h3 className="admin-section__title" style={{ marginBottom: 10 }}>Non-Project Fee Breakdown</h3>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              {data.nonProjectByType.map((row) => (
                <div key={row.feeType} style={{ padding: '10px 14px', borderRadius: '10px', background: '#f9fafb', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>
                    {String(row.feeType).replace(/_/g, ' ')} ({row.count})
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#111827' }}>{fmtINR(row.totalAmount)}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="admin-filters">
          <input
            type="text"
            className="admin-input"
            placeholder="Filter Ledger by Project Code..."
            value={projectCode}
            onChange={(e) => {
              setProjectCode(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <DataTable
          columns={columns}
          data={data?.entries || []}
          loading={loading}
          pagination={{ page, limit: 25, total: data?.total || 0 }}
          onPageChange={setPage}
          search={false}
          emptyMessage="No platform fee ledger entries yet."
        />
      </div>
    </AdminLayout>
  );
}
