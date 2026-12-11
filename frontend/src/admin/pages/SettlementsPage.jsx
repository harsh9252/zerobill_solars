import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import {
  getAdminSettlements,
  releaseAdminSettlement,
  getAdminVendorWallets,
  getAdminVendorWalletDetail,
} from '../../api/admin.js';
import '../styles/AdminPage.css';

const fmtINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending Release' },
  { value: 'released', label: 'Released' },
  { value: 'failed', label: 'Reversed / Failed' },
];

export default function SettlementsPage() {
  const [tab, setTab] = useState('settlements'); // settlements | wallets
  const [items, setItems] = useState([]);
  const [wallets, setWallets] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [projectCode, setProjectCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const [releaseModal, setReleaseModal] = useState(null);
  const [payoutRef, setPayoutRef] = useState('');
  const [releaseNote, setReleaseNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [walletDetail, setWalletDetail] = useState(null);
  const [walletDetailLoading, setWalletDetailLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      if (tab === 'settlements') {
        const res = await getAdminSettlements({ status, projectCode, page, limit: 15 });
        setItems(res?.items || []);
        setPagination(res?.pagination || { page: 1, limit: 15, total: 0 });
      } else {
        const res = await getAdminVendorWallets();
        setWallets(Array.isArray(res) ? res : []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load settlements/wallets');
    } finally {
      setLoading(false);
    }
  }, [tab, status, projectCode, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleReleaseSubmit = async (e) => {
    e.preventDefault();
    if (!releaseModal || submitting) return;
    try {
      setSubmitting(true);
      const payload = releaseModal.mode === 'project'
        ? { projectCode: releaseModal.projectCode }
        : { settlementId: releaseModal.id };
      if (payoutRef.trim()) payload.payoutReference = payoutRef.trim();
      if (releaseNote.trim()) payload.note = releaseNote.trim();

      const res = await releaseAdminSettlement(payload);
      setToast({
        message: `Released ${res.releasedCount} settlement(s) totaling ${fmtINR(res.totalNetReleased)} to vendor wallet.`,
        type: 'success',
      });
      setReleaseModal(null);
      setPayoutRef('');
      setReleaseNote('');
      await loadData();
    } catch (err) {
      setToast({ message: err.message || 'Failed to release settlement', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const openWalletLedger = async (vendorId) => {
    try {
      setWalletDetailLoading(true);
      const detail = await getAdminVendorWalletDetail(vendorId);
      setWalletDetail(detail);
    } catch (err) {
      setToast({ message: err.message || 'Failed to load vendor ledger', type: 'error' });
    } finally {
      setWalletDetailLoading(false);
    }
  };

  const settlementColumns = [
    {
      key: 'projectCode',
      label: 'Project & Milestone',
      render: (v, r) => (
        <div>
          <div className="admin-cell-title">{v} · {r.projectTitle}</div>
          <div className="admin-cell-sub">{r.milestoneTitle || r.note || `Settlement #${r.id}`}</div>
        </div>
      ),
    },
    { key: 'vendorName', label: 'Vendor', render: (v, r) => `${v} (${r.vendorCity || 'India'})` },
    { key: 'grossAmount', label: 'Gross', render: (v) => fmtINR(v) },
    { key: 'platformFee', label: 'Platform Fee', render: (v) => <span style={{ color: '#B45309' }}>-{fmtINR(v)}</span> },
    { key: 'netAmount', label: 'Net Payout', render: (v) => <strong>{fmtINR(v)}</strong> },
    {
      key: 'status',
      label: 'Status',
      render: (v, r) => (
        <div>
          <StatusBadge status={v} />
          {r.vendorConfirmedAt && <div className="admin-cell-sub">Vendor Confirmed</div>}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Action',
      render: (_v, r) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          {['pending', 'approved'].includes(r.status) ? (
            <button
              type="button"
              className="admin-btn-primary admin-btn-sm"
              onClick={() => {
                setReleaseModal({ ...r, mode: 'single' });
                setPayoutRef('');
                setReleaseNote('');
              }}
            >
              Release Payout
            </button>
          ) : (
            <span className="admin-muted">{r.payoutReference || '—'}</span>
          )}
        </div>
      ),
    },
  ];

  const walletColumns = [
    {
      key: 'companyName',
      label: 'Vendor',
      render: (v, r) => (
        <div>
          <div className="admin-cell-title">{v}</div>
          <div className="admin-cell-sub">{[r.city, r.state].filter(Boolean).join(', ')}</div>
        </div>
      ),
    },
    { key: 'balance', label: 'Available Wallet', render: (v) => <strong style={{ color: '#007E3E' }}>{fmtINR(v)}</strong> },
    { key: 'pendingBalance', label: 'Pending Release', render: (v) => <strong style={{ color: '#B45309' }}>{fmtINR(v)}</strong> },
    { key: 'totalGrossReleased', label: 'Gross Released', render: (v) => fmtINR(v) },
    { key: 'totalFeesDeducted', label: 'Fees Deducted', render: (v) => fmtINR(v) },
    {
      key: 'ledger',
      label: 'Ledger',
      render: (_v, r) => (
        <button type="button" className="admin-btn-outline admin-btn-sm" onClick={() => openWalletLedger(r.vendorId)}>
          View Ledger
        </button>
      ),
    },
  ];

  return (
    <AdminLayout title="Settlements & Wallets">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Finance · Vendor Settlements &amp; Wallets</h2>
          </div>
          <div className="admin-header-actions">
            {projectCode.trim() && tab === 'settlements' && (
              <button
                type="button"
                className="admin-btn-primary"
                onClick={() => {
                  setReleaseModal({ mode: 'project', projectCode: projectCode.trim() });
                  setPayoutRef('');
                  setReleaseNote('');
                }}
              >
                Release All Pending for {projectCode.trim()}
              </button>
            )}
            <button type="button" className="admin-btn-secondary" onClick={loadData} disabled={loading}>
              Refresh
            </button>
          </div>
        </div>

        <div className="admin-chips">
          <button
            type="button"
            className={`admin-chip${tab === 'settlements' ? ' is-active' : ''}`}
            onClick={() => setTab('settlements')}
          >
            Settlements Queue
          </button>
          <button
            type="button"
            className={`admin-chip${tab === 'wallets' ? ' is-active' : ''}`}
            onClick={() => setTab('wallets')}
          >
            Vendor Wallets &amp; Ledgers
          </button>
        </div>

        {tab === 'settlements' && (
          <div className="admin-filters">
            <input
              type="text"
              className="admin-input"
              placeholder="Project Code (e.g. ZBE-00001)"
              value={projectCode}
              onChange={(e) => {
                setProjectCode(e.target.value);
                setPage(1);
              }}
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
          </div>
        )}

        <DataTable
          columns={tab === 'settlements' ? settlementColumns : walletColumns}
          data={tab === 'settlements' ? items : wallets}
          loading={loading}
          error={error}
          pagination={tab === 'settlements' ? pagination : null}
          onPageChange={tab === 'settlements' ? setPage : null}
          search={tab === 'wallets'}
          searchPlaceholder="Search vendor..."
          emptyMessage={tab === 'settlements' ? 'No settlements found.' : 'No vendor wallets found.'}
        />

        {releaseModal && (
          <div className="admin-modal-overlay" onClick={() => !submitting && setReleaseModal(null)}>
            <div className="admin-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
              <h3>
                {releaseModal.mode === 'project'
                  ? `Release Pending Settlements — ${releaseModal.projectCode}`
                  : `Release Settlement #${releaseModal.id}`}
              </h3>
              {releaseModal.mode === 'single' && (
                <p className="admin-muted" style={{ marginBottom: 12 }}>
                  Vendor: <strong>{releaseModal.vendorName}</strong> • Gross: {fmtINR(releaseModal.grossAmount)} •
                  Fee: {fmtINR(releaseModal.platformFee)} • Net Payout: <strong>{fmtINR(releaseModal.netAmount)}</strong>
                </p>
              )}
              <form onSubmit={handleReleaseSubmit}>
                <div className="admin-form-group">
                  <label>Payout / Bank UTR Reference (optional)</label>
                  <input
                    type="text"
                    value={payoutRef}
                    onChange={(e) => setPayoutRef(e.target.value)}
                    placeholder="Auto-generated if blank"
                  />
                </div>
                <div className="admin-form-group">
                  <label>Note (optional)</label>
                  <input
                    type="text"
                    value={releaseNote}
                    onChange={(e) => setReleaseNote(e.target.value)}
                    placeholder="Settlement remarks..."
                  />
                </div>
                <div className="admin-modal__actions">
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    disabled={submitting}
                    onClick={() => setReleaseModal(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="admin-btn-primary" disabled={submitting}>
                    {submitting ? 'Releasing...' : 'Confirm Release'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {(walletDetail || walletDetailLoading) && (
          <div className="admin-modal-overlay" onClick={() => setWalletDetail(null)}>
            <div
              className="admin-modal"
              style={{ maxWidth: '720px' }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
              {walletDetailLoading ? (
                <p className="admin-loading">Loading vendor ledger…</p>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h3 style={{ margin: 0 }}>{walletDetail.companyName} — Wallet Ledger</h3>
                    <button type="button" className="admin-btn-secondary admin-btn-sm" onClick={() => setWalletDetail(null)}>
                      Close
                    </button>
                  </div>
                  <p className="admin-muted" style={{ marginBottom: 14 }}>
                    Available: <strong>{fmtINR(walletDetail.balance)}</strong> • Pending Release:{' '}
                    <strong>{fmtINR(walletDetail.pendingBalance)}</strong>
                  </p>
                  <div className="admin-table-wrap" style={{ maxHeight: '55vh', overflowY: 'auto' }}>
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Type</th>
                          <th>Project</th>
                          <th>Amount</th>
                          <th>Balance After</th>
                          <th>Note</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(walletDetail.transactions || []).length === 0 ? (
                          <tr>
                            <td colSpan={6} className="admin-muted">No wallet transactions yet.</td>
                          </tr>
                        ) : (
                          walletDetail.transactions.map((t) => (
                            <tr key={t.id}>
                              <td>{new Date(t.createdAt).toLocaleString()}</td>
                              <td><span className="admin-cap">{t.direction} ({t.refType})</span></td>
                              <td>{t.projectCode || '—'}</td>
                              <td style={{ color: t.direction === 'debit' ? '#dc2626' : '#007E3E', fontWeight: 700 }}>
                                {t.direction === 'debit' ? '-' : '+'}{fmtINR(t.amount)}
                              </td>
                              <td>{fmtINR(t.balanceAfter)}</td>
                              <td>{t.note || '—'}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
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
