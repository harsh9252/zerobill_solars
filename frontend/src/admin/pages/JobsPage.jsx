import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import { getAdminJobs, runAdminJob, retryAdminJob } from '../../api/admin.js';
import '../styles/AdminPage.css';

const AVAILABLE_JOBS = [
  { key: 'close_bidding', label: 'Close / Extend Bidding' },
  { key: 'dlp_escalation', label: 'DLP Escalation' },
  { key: 'dlp_expiry_reminder', label: 'DLP Expiry Reminders' },
  { key: 'amc_renewal_reminder', label: 'AMC Renewal Reminders' },
  { key: 'milestone_payment_reminder', label: 'Milestone Payment Reminders' },
  { key: 'vendor_kyc_stale', label: 'Stale Vendor KYC' },
  { key: 'otp_cleanup', label: 'OTP Cleanup' },
  { key: 'session_cleanup', label: 'Session Cleanup' },
];

export default function JobsPage() {
  const [view, setView] = useState('scheduled'); // 'scheduled' | 'runs'
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0 });
  const [loading, setLoading] = useState(true);
  const [runningJob, setRunningJob] = useState('');
  const [retryingId, setRetryingId] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const loadJobs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getAdminJobs({ view, status, page, limit: 20 });
      setItems(res?.items || []);
      setPagination(res?.pagination || { page: 1, limit: 20, total: 0 });
    } catch (err) {
      setToast({ message: err.message || 'Failed to load background jobs', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [view, status, page]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleRunJob = async (jobName) => {
    if (runningJob) return;
    try {
      setRunningJob(jobName);
      const res = await runAdminJob(jobName);
      setToast({
        message: `Job "${jobName}" completed (${res?.processedCount ?? 0} processed).`,
        type: 'success',
      });
      await loadJobs();
    } catch (err) {
      setToast({ message: err.message || `Job "${jobName}" failed`, type: 'error' });
    } finally {
      setRunningJob('');
    }
  };

  const handleRetryJob = async (jobId) => {
    if (retryingId) return;
    try {
      setRetryingId(jobId);
      await retryAdminJob(jobId);
      setToast({ message: `Job #${jobId} re-queued for execution.`, type: 'success' });
      await loadJobs();
    } catch (err) {
      setToast({ message: err.message || 'Failed to retry job', type: 'error' });
    } finally {
      setRetryingId(null);
    }
  };

  const scheduledColumns = [
    { key: 'id', label: 'Job #' },
    { key: 'jobKey', label: 'Job Key' },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'attempts',
      label: 'Attempts',
      render: (val, row) => `${val ?? 0} / ${row.maxAttempts ?? 3}`,
    },
    {
      key: 'runAt',
      label: 'Run At',
      render: (val) => (val ? new Date(val).toLocaleString('en-GB') : '—'),
    },
    {
      key: 'lastError',
      label: 'Last Error',
      render: (val) =>
        val ? (
          <span style={{ color: 'var(--ap-danger)', fontSize: '12px' }}>{String(val).slice(0, 140)}</span>
        ) : (
          <span style={{ fontSize: '12px', color: '#6b7280' }}>—</span>
        ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) =>
        row.status === 'failed' ? (
          <button
            type="button"
            className="admin-btn-secondary"
            disabled={retryingId === row.id}
            onClick={() => handleRetryJob(row.id)}
          >
            {retryingId === row.id ? 'Retrying...' : 'Retry'}
          </button>
        ) : (
          '—'
        ),
    },
  ];

  const runColumns = [
    { key: 'id', label: 'Run #' },
    { key: 'jobName', label: 'Job Name' },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
    { key: 'processedCount', label: 'Processed' },
    {
      key: 'startedAt',
      label: 'Started At',
      render: (val) => (val ? new Date(val).toLocaleString('en-GB') : '—'),
    },
    {
      key: 'errorMessage',
      label: 'Error / Details',
      render: (val, row) =>
        val ? (
          <span style={{ color: 'var(--ap-danger)', fontSize: '12px' }}>{String(val).slice(0, 140)}</span>
        ) : (
          <span style={{ fontSize: '12px', color: '#4b5563' }}>
            {row.details ? JSON.stringify(row.details) : 'OK'}
          </span>
        ),
    },
  ];

  const statusChips =
    view === 'scheduled'
      ? [
          { value: '', label: 'All Queued' },
          { value: 'failed', label: 'Failed Only' },
          { value: 'pending', label: 'Pending' },
          { value: 'running', label: 'Running' },
          { value: 'done', label: 'Done' },
        ]
      : [
          { value: '', label: 'All Runs' },
          { value: 'failed', label: 'Failed Only' },
          { value: 'success', label: 'Success' },
          { value: 'running', label: 'Running' },
        ];

  return (
    <AdminLayout title="Background Jobs">
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <h2>Background Jobs &amp; Failure Monitor</h2>
            <p className="admin-muted">
              Track scheduled queue items, node-cron executions, retries, and failures.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {AVAILABLE_JOBS.map((j) => (
              <button
                key={j.key}
                type="button"
                className="admin-btn-secondary"
                disabled={Boolean(runningJob)}
                onClick={() => handleRunJob(j.key)}
              >
                {runningJob === j.key ? 'Running...' : j.label}
              </button>
            ))}
          </div>
        </div>

        <div className="admin-chips" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`admin-chip${view === 'scheduled' ? ' is-active' : ''}`}
              onClick={() => { setView('scheduled'); setStatus(''); setPage(1); }}
            >
              Scheduled Queue
            </button>
            <button
              type="button"
              className={`admin-chip${view === 'runs' ? ' is-active' : ''}`}
              onClick={() => { setView('runs'); setStatus(''); setPage(1); }}
            >
              Execution History
            </button>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {statusChips.map((f) => (
              <button
                key={f.value || 'all'}
                type="button"
                className={`admin-chip${status === f.value ? ' is-active' : ''}`}
                onClick={() => { setStatus(f.value); setPage(1); }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <DataTable
          columns={view === 'scheduled' ? scheduledColumns : runColumns}
          data={items}
          loading={loading}
          search={false}
          emptyMessage={view === 'scheduled' ? 'No scheduled jobs found.' : 'No background job runs logged yet.'}
          pagination={pagination}
          onPageChange={(next) => setPage(next)}
        />

        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
      </div>
    </AdminLayout>
  );
}
