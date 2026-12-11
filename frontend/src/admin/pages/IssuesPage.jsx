import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import {
  getAdminIssues,
  getAdminIssuesSummary,
  getAdminIssueAssignees,
} from '../../api/admin.js';
import '../styles/AdminPage.css';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'open', label: 'Open' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'reopened', label: 'Reopened' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

const QUICK_STATUS = [
  { value: '', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'reopened', label: 'Reopened' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

export default function IssuesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [assignees, setAssignees] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0 });
  const [status, setStatus] = useState(() => searchParams.get('status') || '');
  const [assignedTo, setAssignedTo] = useState(() => searchParams.get('assignedTo') || '');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getAdminIssueAssignees()
      .then((res) => setAssignees(Array.isArray(res) ? res : res?.items || []))
      .catch(() => {});
  }, []);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [listRes, summaryRes] = await Promise.all([
        getAdminIssues({
          status,
          assignedTo,
          search,
          page,
          limit: 15,
        }),
        getAdminIssuesSummary(),
      ]);
      setItems(listRes?.items || []);
      setPagination(listRes?.pagination || { page: 1, limit: 15, total: 0 });
      setSummary(summaryRes || null);
    } catch (err) {
      setError(err.message || 'Failed to load issues');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [status, assignedTo, search, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const applyStatus = (next) => {
    setStatus(next);
    setPage(1);
    const params = {};
    if (next) params.status = next;
    if (assignedTo) params.assignedTo = assignedTo;
    setSearchParams(params);
  };

  const handleReset = () => {
    setStatus('');
    setAssignedTo('');
    setSearchInput('');
    setSearch('');
    setPage(1);
    setSearchParams({});
  };

  const assigneeOptions = [
    { value: '', label: 'All Assignees' },
    ...assignees.map((a) => ({
      value: String(a.id),
      label: a.fullName || a.email || `Admin #${a.id}`,
    })),
  ];

  const columns = [
    {
      key: 'issueCode',
      label: 'Issue & Category',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">{val || `#${row.id}`} · {row.category}</div>
          <div className="admin-cell-sub">
            {row.projectCode ? `${row.projectCode} · ${row.projectName}` : 'General Issue'}
          </div>
        </div>
      ),
    },
    {
      key: 'raisedBy',
      label: 'Customer',
      render: (c) => (
        <div>
          <div className="admin-cell-title">{c?.name || 'Customer'}</div>
          <div className="admin-cell-sub">{c?.phone || '—'}</div>
        </div>
      ),
    },
    {
      key: 'vendorName',
      label: 'Vendor',
      render: (val) => val || '—',
    },
    {
      key: 'assignedTo',
      label: 'Assigned To',
      render: (a) => a?.name || 'Unassigned',
    },
    {
      key: 'createdAt',
      label: 'Filed On',
      render: (val) => (val ? new Date(val).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'),
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
  ];

  return (
    <AdminLayout title="Issues & Disputes">
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <h2>Issues &amp; Disputes</h2>
            {summary && (
              <div className="admin-pill-group">
                <span className="admin-pill admin-pill--lg">{summary.totalCount} total</span>
                <span className="admin-pill admin-pill--lg admin-pill--warn">
                  {(summary.openCount || 0) + (summary.underReviewCount || 0)} open
                </span>
                <span className="admin-pill admin-pill--lg admin-pill--danger">
                  {summary.unassignedCount || 0} unassigned
                </span>
                <span className="admin-pill admin-pill--lg admin-pill--ok">
                  {(summary.resolvedCount || 0) + (summary.closedCount || 0)} resolved
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="admin-chips" role="group" aria-label="Issue status filter">
          {QUICK_STATUS.map((o) => (
            <button
              key={o.value || 'all'}
              type="button"
              className={`admin-chip${status === o.value ? ' is-active' : ''}`}
              onClick={() => applyStatus(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="admin-filters"
          role="search"
        >
          <CustomDropdown
            placeholder="All Statuses"
            value={status}
            onChange={(val) => applyStatus(val)}
            options={STATUS_OPTIONS}
          />
          <CustomDropdown
            placeholder="All Assignees"
            value={assignedTo}
            onChange={(val) => {
              setAssignedTo(val);
              setPage(1);
            }}
            options={assigneeOptions}
          />
          <input
            type="text"
            className="admin-input admin-input--grow"
            placeholder="Search DSP code, category, project code, customer, vendor..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="admin-btn-primary">Search</button>
          {(status || assignedTo || search || searchInput) && (
            <button type="button" className="admin-btn-secondary" onClick={handleReset}>
              Reset
            </button>
          )}
        </form>

        {error && <div className="admin-error" role="alert">{error}</div>}

        <DataTable
          columns={columns}
          data={items}
          loading={loading}
          emptyMessage="No issues or disputes found."
          pagination={{
            page: pagination.page,
            limit: pagination.limit,
            total: pagination.total,
            onPageChange: (next) => setPage(next),
          }}
          onRowClick={(row) => navigate(`/admin/issues/${row.id}`)}
        />
      </div>
    </AdminLayout>
  );
}
