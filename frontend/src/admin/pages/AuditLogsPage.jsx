import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import '../styles/AdminPage.css';

const ENTITY_OPTIONS = [
  { value: '', label: 'All entities' },
  { value: 'vendor', label: 'Vendor' },
  { value: 'requirement', label: 'Requirement' },
  { value: 'bid', label: 'Bid' },
  { value: 'user', label: 'User' },
  { value: 'users', label: 'Admin Users' },
  { value: 'roles', label: 'Roles' },
  { value: 'platform_settings', label: 'Settings' },
  { value: 'banners', label: 'Banners' },
];

import { getAuditLogs } from '../../api/admin.js';

const PAGE_SIZE = 20;

const formatJsonPreview = (val) => {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'string') {
    return val.length > 60 ? `${val.slice(0, 60)}…` : val;
  }
  try {
    const str = JSON.stringify(val);
    return str.length > 60 ? `${str.slice(0, 60)}…` : str;
  } catch {
    return String(val);
  }
};

const formatJsonFull = (val) => {
  if (val === null || val === undefined || val === '') return 'None';
  if (typeof val === 'string') {
    try {
      return JSON.stringify(JSON.parse(val), null, 2);
    } catch {
      return val;
    }
  }
  try {
    return JSON.stringify(val, null, 2);
  } catch {
    return String(val);
  }
};

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0 });
  const [page, setPage] = useState(1);
  const [actionInput, setActionInput] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [entityTypeFilter, setEntityTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = { page, limit: PAGE_SIZE };
      if (actionFilter) params.action = actionFilter;
      if (entityTypeFilter) params.entity_type = entityTypeFilter;

      const res = await getAuditLogs(params);
      const logsArray = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
          ? res
          : res?.logs || [];

      setLogs(logsArray);
      setPagination(
        res?.pagination || { page, limit: PAGE_SIZE, total: logsArray.length }
      );
    } catch (err) {
      setError(err.message || 'Failed to load audit logs');
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter, entityTypeFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    if (!selectedLog) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedLog(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedLog]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setActionFilter(actionInput.trim());
  };

  const handleReset = () => {
    setActionInput('');
    setActionFilter('');
    setEntityTypeFilter('');
    setPage(1);
  };

  const hasFilters = Boolean(actionInput || actionFilter || entityTypeFilter);

  const columns = [
    {
      key: 'created_at',
      label: 'Timestamp',
      render: (val) => (
        <div>
          <div>{new Date(val).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
          <div className="admin-cell-sub">{new Date(val).toLocaleTimeString()}</div>
        </div>
      ),
    },
    {
      key: 'action',
      label: 'Action',
      render: (val, row) => (
        <div>
          <span className="admin-tag">{val}</span>
          {row.actor_role && (
            <div className="admin-cell-sub">
              Actor #{row.actor_id ?? '—'} · {row.actor_role}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'entity_type',
      label: 'Entity',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">{val || '—'}</div>
          <div className="admin-cell-sub">ID: {row.entity_id || '—'}</div>
        </div>
      ),
    },
    {
      key: 'new_value',
      label: 'Change Summary',
      render: (_, row) => (
        <div className="admin-cell-sub" style={{ maxWidth: 300, wordBreak: 'break-word' }}>
          {row.old_value
            ? `${formatJsonPreview(row.old_value)} → ${formatJsonPreview(row.new_value)}`
            : formatJsonPreview(row.new_value)}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Details',
      render: (_, row) => (
        <button
          type="button"
          className="admin-btn-secondary admin-btn-sm"
          onClick={() => setSelectedLog(row)}
        >
          Inspect
        </button>
      ),
    },
  ];

  return (
    <AdminLayout title="Audit Logs">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Audit Logs</h2>
            {!loading && !error && (
              <span className="admin-section__meta">
                <strong>{pagination.total ?? logs.length}</strong> events
              </span>
            )}
          </div>
          <button
            type="button"
            className="admin-btn-secondary"
            onClick={fetchLogs}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        <form onSubmit={handleFilterSubmit} className="admin-filters" role="search">
          <CustomDropdown
            placeholder="All entities"
            value={entityTypeFilter}
            onChange={(val) => {
              setEntityTypeFilter(val);
              setPage(1);
            }}
            options={ENTITY_OPTIONS}
          />

          <input
            type="search"
            className="admin-input admin-input--grow"
            placeholder="Exact action code (e.g., vendor.kyc.approve, settings.update)"
            aria-label="Filter by action code"
            value={actionInput}
            onChange={(e) => setActionInput(e.target.value)}
          />

          <button type="submit" className="admin-btn-primary">
            Filter
          </button>

          {hasFilters && (
            <button type="button" className="admin-btn-secondary" onClick={handleReset}>
              Clear
            </button>
          )}
        </form>

        <DataTable
          columns={columns}
          data={logs}
          loading={loading}
          error={error}
          search={false}
          pagination={pagination}
          onPageChange={setPage}
          emptyMessage="No audit log events match your filter."
        />

        {selectedLog && (
          <div
            className="admin-modal-overlay"
            onClick={() => setSelectedLog(null)}
            role="presentation"
          >
            <div
              className="admin-modal admin-modal--wide"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="admin-modal__head">
                <strong>Audit Event #{selectedLog.id} · {selectedLog.action}</strong>
                <button
                  type="button"
                  className="admin-icon-btn"
                  aria-label="Close audit detail"
                  onClick={() => setSelectedLog(null)}
                >
                  ✕
                </button>
              </div>
              <div className="admin-modal__body admin-modal__body--left">
                <dl className="admin-dl">
                  <div className="admin-dl__item">
                    <dt className="admin-dl__label">Timestamp</dt>
                    <dd className="admin-dl__value">
                      {new Date(selectedLog.created_at).toLocaleString()}
                    </dd>
                  </div>
                  <div className="admin-dl__item">
                    <dt className="admin-dl__label">Actor</dt>
                    <dd className="admin-dl__value">
                      #{selectedLog.actor_id ?? '—'} ({selectedLog.actor_role || 'system'})
                    </dd>
                  </div>
                  <div className="admin-dl__item">
                    <dt className="admin-dl__label">Entity</dt>
                    <dd className="admin-dl__value">
                      {selectedLog.entity_type} #{selectedLog.entity_id || '—'}
                    </dd>
                  </div>
                  <div className="admin-dl__item">
                    <dt className="admin-dl__label">IP Address</dt>
                    <dd className="admin-dl__value">{selectedLog.ip || '—'}</dd>
                  </div>
                </dl>

                <section className="admin-section">
                  <h3 className="admin-section__title">Previous Value</h3>
                  <pre className="admin-code-block">
                    {formatJsonFull(selectedLog.old_value)}
                  </pre>
                </section>

                <section className="admin-section">
                  <h3 className="admin-section__title">New Value</h3>
                  <pre className="admin-code-block">
                    {formatJsonFull(selectedLog.new_value)}
                  </pre>
                </section>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
