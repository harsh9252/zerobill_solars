import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import { getAdminProjects, getAdminProjectsSummary } from '../../api/admin.js';
import '../styles/AdminPage.css';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'awaiting_start', label: 'Awaiting Start' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completion_requested', label: 'Completion Requested' },
  { value: 'completed', label: 'Completed' },
  { value: 'disputed', label: 'Disputed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const QUICK_STATUS = [
  { value: '', label: 'All' },
  { value: 'awaiting_start', label: 'Awaiting Start' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'disputed', label: 'Disputed' },
];

const PROPERTY_OPTIONS = [
  { value: '', label: 'All Property Types' },
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'industrial', label: 'Industrial' },
];

const DELAY_OPTIONS = [
  { value: '', label: 'All Timelines' },
  { value: 'true', label: 'Delayed Only' },
  { value: 'false', label: 'On Schedule' },
];

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0 });
  const [status, setStatus] = useState(() => searchParams.get('status') || '');
  const [propertyType, setPropertyType] = useState(() => searchParams.get('propertyType') || '');
  const [delayed, setDelayed] = useState(() => searchParams.get('delayed') || '');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [listRes, summaryRes] = await Promise.all([
        getAdminProjects({
          status,
          propertyType,
          delayed,
          search,
          page,
          limit: 15,
        }),
        getAdminProjectsSummary(),
      ]);
      setItems(listRes?.items || []);
      setPagination(listRes?.pagination || { page: 1, limit: 15, total: 0 });
      setSummary(summaryRes || null);
    } catch (err) {
      setError(err.message || 'Failed to load projects');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [status, propertyType, delayed, search, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const applyStatus = (next) => {
    setStatus(next);
    setPage(1);
    const params = {};
    if (next) params.status = next;
    if (propertyType) params.propertyType = propertyType;
    if (delayed) params.delayed = delayed;
    setSearchParams(params);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleReset = () => {
    setStatus('');
    setPropertyType('');
    setDelayed('');
    setSearchInput('');
    setSearch('');
    setPage(1);
    setSearchParams({});
  };

  const hasFilters = Boolean(status || propertyType || delayed || search || searchInput);

  const columns = [
    {
      key: 'projectCode',
      label: 'Project Code & Title',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">
            <span>{val}</span>
            {row.isDelayed && (
              <span className="admin-pill admin-pill--danger">
                DELAYED{row.delayDays > 0 ? ` (${row.delayDays}d)` : ''}
              </span>
            )}
            {row.reassignmentCount > 0 && (
              <span className="admin-pill">REASSIGNED ×{row.reassignmentCount}</span>
            )}
          </div>
          <div className="admin-cell-sub">
            {row.title} · {row.requirementCode || `REQ-${row.requirementId}`}
          </div>
        </div>
      ),
    },
    {
      key: 'customer',
      label: 'Customer',
      render: (c) => (
        <div>
          <div className="admin-cell-title">{c?.fullName || 'Customer'}</div>
          <div className="admin-cell-sub">{c?.phone || '—'}</div>
        </div>
      ),
    },
    {
      key: 'vendor',
      label: 'Assigned Vendor',
      render: (v) => (
        <div>
          <div className="admin-cell-title">{v?.companyName || 'Vendor'}</div>
          <div className="admin-cell-sub">{[v?.city, v?.state].filter(Boolean).join(', ') || '—'}</div>
        </div>
      ),
    },
    {
      key: 'totalAmount',
      label: 'Value & Specs',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">₹{Number(val || 0).toLocaleString('en-IN')}</div>
          <div className="admin-cell-sub">
            <span className="admin-cap">{row.propertyType}</span> ·{' '}
            {row.capacityKw ? `${row.capacityKw} kW` : row.type?.toUpperCase()} · Fee ₹
            {Number(row.platformFee || 0).toLocaleString('en-IN')}
          </div>
        </div>
      ),
    },
    {
      key: 'expectedCompletionAt',
      label: 'Est. Completion',
      render: (val, row) => {
        if (!val) return '—';
        const d = new Date(val);
        return (
          <div style={row.isDelayed ? { color: 'var(--ap-danger-dark)' } : undefined}>
            <div>{d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
            <div className="admin-cell-sub">{row.progressPct ?? 0}% complete</div>
          </div>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'actions',
      label: 'Action',
      render: (_, row) => (
        <button
          type="button"
          className="admin-btn-primary admin-btn-sm"
          onClick={() => navigate(`/admin/projects/${encodeURIComponent(row.projectCode)}`)}
        >
          Manage
        </button>
      ),
    },
  ];

  return (
    <AdminLayout title="Projects">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Marketplace Projects</h2>
            {summary && (
              <div className="admin-pill-group">
                <span className="admin-pill admin-pill--lg">{summary.totalCount} total</span>
                <span className="admin-pill admin-pill--lg admin-pill--ok">
                  {summary.awaitingStartCount + summary.inProgressCount} active
                </span>
                <span className="admin-pill admin-pill--lg admin-pill--danger">
                  {summary.delayedCount} delayed
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="admin-chips" role="group" aria-label="Quick project status filter">
          {QUICK_STATUS.map((o) => (
            <button
              key={o.value || 'all'}
              type="button"
              className={`admin-chip${status === o.value && !delayed ? ' is-active' : ''}`}
              aria-pressed={status === o.value && !delayed}
              onClick={() => {
                setDelayed('');
                applyStatus(o.value);
              }}
            >
              {o.label}
            </button>
          ))}
          <button
            type="button"
            className={`admin-chip${delayed === 'true' ? ' is-active' : ''}`}
            aria-pressed={delayed === 'true'}
            onClick={() => {
              setDelayed(delayed === 'true' ? '' : 'true');
              setPage(1);
            }}
          >
            Delayed Only
          </button>
        </div>

        <form onSubmit={handleSearchSubmit} className="admin-filters" role="search">
          <CustomDropdown
            placeholder="All Statuses"
            value={status}
            onChange={(val) => applyStatus(val)}
            options={STATUS_OPTIONS}
          />
          <CustomDropdown
            placeholder="All Property Types"
            value={propertyType}
            onChange={(val) => {
              setPropertyType(val);
              setPage(1);
            }}
            options={PROPERTY_OPTIONS}
          />
          <CustomDropdown
            placeholder="All Timelines"
            value={delayed}
            onChange={(val) => {
              setDelayed(val);
              setPage(1);
            }}
            options={DELAY_OPTIONS}
          />
          <input
            type="text"
            className="admin-input admin-input--grow"
            placeholder="Search Project Code, title, customer, vendor..."
            aria-label="Search projects"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="admin-btn-primary">
            Search
          </button>
          {hasFilters && (
            <button type="button" className="admin-btn-secondary" onClick={handleReset}>
              Reset
            </button>
          )}
        </form>

        {error && (
          <div className="admin-error" role="alert">
            {error}
          </div>
        )}

        <DataTable
          columns={columns}
          data={items}
          loading={loading}
          emptyMessage="No projects found matching your criteria."
          pagination={{
            page: pagination.page,
            limit: pagination.limit,
            total: pagination.total,
            onPageChange: (next) => setPage(next),
          }}
        />
      </div>
    </AdminLayout>
  );
}
