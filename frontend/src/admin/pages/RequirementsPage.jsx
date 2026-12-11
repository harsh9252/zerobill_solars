import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import { getAdminRequirements, getAdminRequirementsSummary } from '../../api/admin.js';
import '../styles/AdminPage.css';

const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'awaiting_estimation', label: 'Awaiting Estimation (Path B)' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'needs_changes', label: 'Changes Requested' },
  { value: 'open_for_bidding', label: 'Open for Bidding' },
  { value: 'approved', label: 'Approved' },
  { value: 'bidding', label: 'Bidding' },
  { value: 'finalized', label: 'Finalized' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PROPERTY_OPTIONS = [
  { value: '', label: 'All Property Types' },
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'industrial', label: 'Industrial' },
];

const QUICK_STATUS = [
  { value: '', label: 'All' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'awaiting_estimation', label: 'Awaiting estimation' },
  { value: 'under_review', label: 'Under review' },
  { value: 'open_for_bidding', label: 'Open for bidding' },
  { value: 'finalized', label: 'Finalized' },
];

export default function RequirementsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 });
  const [status, setStatus] = useState(() => searchParams.get('status') || '');
  const [propertyType, setPropertyType] = useState(() => searchParams.get('propertyType') || '');
  const [stateFilter, setStateFilter] = useState('');
  const [cityFilter, setCityFilter] = useState('');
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
        getAdminRequirements({
          status,
          propertyType,
          state: stateFilter,
          city: cityFilter,
          search,
          page,
          limit: 10,
        }),
        getAdminRequirementsSummary(),
      ]);
      setItems(listRes?.items || []);
      setPagination(listRes?.pagination || { page: 1, limit: 10, total: 0 });
      setSummary(summaryRes || null);
    } catch (err) {
      setError(err.message || 'Failed to load requirements');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [status, propertyType, stateFilter, cityFilter, search, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const applyStatus = (next) => {
    setStatus(next);
    setPage(1);
    const nextParams = {};
    if (next) nextParams.status = next;
    if (propertyType) nextParams.propertyType = propertyType;
    setSearchParams(nextParams);
  };

  const columns = [
    {
      key: 'title',
      label: 'Requirement',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">
            <span>{val}</span>
            {row.isNew && <span className="admin-pill">NEW</span>}
          </div>
          <div className="admin-cell-sub">
            {row.requirementCode || `#${row.id}`} • {row.type?.toUpperCase()} • Path {row.capacityPath}
          </div>
        </div>
      ),
    },
    {
      key: 'customerName',
      label: 'Customer',
      render: (val, row) => (
        <div>
          <div>{val || 'Customer'}</div>
          <div className="admin-cell-sub">{row.customerPhone || '—'}</div>
        </div>
      ),
    },
    {
      key: 'propertyType',
      label: 'Type & Capacity',
      render: (val, row) => (
        <div>
          <div className="admin-cap">{val}</div>
          <div className="admin-cell-sub">
            {row.capacityKw ? `${row.capacityKw} kW` : 'Needs Path B Estimate'}
          </div>
        </div>
      ),
    },
    {
      key: 'city',
      label: 'Location',
      render: (_, row) => [row.city, row.state].filter(Boolean).join(', ') || '—',
    },
    {
      key: 'eligibleVendorsCount',
      label: 'Eligible / Bids',
      render: (val, row) => `${val ?? 0} vendors • ${row.bidsCount ?? 0} bids`,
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
          onClick={() => navigate(`/admin/requirements/${row.id}`)}
        >
          Review
        </button>
      ),
    },
  ];

  return (
    <AdminLayout title="Requirements Queue">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Customer Requirements</h2>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#6B7280' }}>
              A list of all solar requirements awaiting action.
            </p>
          </div>
        </div>

        <div className="admin-chips" role="group" aria-label="Quick status filter">
          {QUICK_STATUS.map((o) => (
            <button
              key={o.value || 'all'}
              type="button"
              className={`admin-chip${status === o.value ? ' is-active' : ''}`}
              aria-pressed={status === o.value}
              onClick={() => applyStatus(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="admin-filters">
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

          <input
            type="text"
            className="admin-input admin-input--sm"
            placeholder="State"
            aria-label="Filter by state"
            value={stateFilter}
            onChange={(e) => {
              setStateFilter(e.target.value);
              setPage(1);
            }}
          />

          <input
            type="text"
            className="admin-input admin-input--sm"
            placeholder="City"
            aria-label="Filter by city"
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value);
              setPage(1);
            }}
          />

          <input
            type="text"
            className="admin-input admin-input--grow"
            placeholder="Search title, code, customer..."
            aria-label="Search requirements"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />

          <button type="submit" className="admin-btn-primary">
            Search
          </button>
        </form>

        <DataTable
          columns={columns}
          data={items}
          loading={loading}
          error={error}
          search={false}
          pagination={pagination}
          onPageChange={(nextPage) => setPage(nextPage)}
          emptyMessage="No requirements match the selected filters."
        />
      </div>
    </AdminLayout>
  );
}