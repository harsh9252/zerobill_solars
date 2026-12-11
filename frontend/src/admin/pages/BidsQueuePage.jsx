import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import { getAdminBids, getAdminBidsSummary } from '../../api/admin.js';
import '../styles/AdminPage.css';

const STATUS_OPTIONS = [
  { value: 'pending_verification', label: 'Pending Verification' },
  { value: 'verified', label: 'Verified (Live)' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
  { value: 'all', label: 'All Bids' },
];

const QUICK_STATUS = [
  { value: 'pending_verification', label: 'Pending' },
  { value: 'verified', label: 'Verified (Live)' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'won', label: 'Won' },
  { value: 'all', label: 'All' },
];

const PROPERTY_OPTIONS = [
  { value: '', label: 'All Property Types' },
  { value: 'residential', label: 'Residential' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'industrial', label: 'Industrial' },
];

const TYPE_OPTIONS = [
  { value: '', label: 'All Categories' },
  { value: 'new', label: 'New Installation' },
  { value: 'om', label: 'AMC / O&M' },
];

export default function BidsQueuePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0 });
  const [status, setStatus] = useState(() => searchParams.get('status') || 'pending_verification');
  const [propertyType, setPropertyType] = useState(() => searchParams.get('propertyType') || '');
  const [type, setType] = useState(() => searchParams.get('type') || '');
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
        getAdminBids({
          status,
          propertyType,
          type,
          search,
          page,
          limit: 15,
        }),
        getAdminBidsSummary(),
      ]);
      setItems(listRes?.items || []);
      setPagination(listRes?.pagination || { page: 1, limit: 15, total: 0 });
      setSummary(summaryRes || null);
    } catch (err) {
      setError(err.message || 'Failed to load bids queue');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [status, propertyType, type, search, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const applyStatus = (next) => {
    setStatus(next);
    setPage(1);
    const params = {};
    if (next) params.status = next;
    if (propertyType) params.propertyType = propertyType;
    if (type) params.type = type;
    setSearchParams(params);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleReset = () => {
    setStatus('pending_verification');
    setPropertyType('');
    setType('');
    setSearchInput('');
    setSearch('');
    setPage(1);
    setSearchParams({ status: 'pending_verification' });
  };

  const hasExtraFilters = Boolean(propertyType || type || search || searchInput);

  const columns = [
    {
      key: 'id',
      label: 'Bid & Requirement',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">
            <span>#{val} · {row.requirement?.title || `Req #${row.requirementId}`}</span>
            {row.status === 'pending_verification' && (
              <span className="admin-pill">PENDING</span>
            )}
          </div>
          <div className="admin-cell-sub">
            {row.requirement?.requirementCode || `REQ-${row.requirementId}`} ·{' '}
            <span className="admin-cap">{row.requirement?.propertyType || '—'}</span> ·{' '}
            {row.requirement?.capacityKw ? `${row.requirement.capacityKw} kW` : 'AMC'}
            {row.requirement?.includesBattery ? ' · Battery Required' : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'vendor',
      label: 'Vendor',
      render: (v) => (
        <div>
          <div className="admin-cell-title">{v?.companyName || 'Vendor'}</div>
          <div className="admin-cell-sub">
            {[v?.city, v?.state].filter(Boolean).join(', ') || '—'} · ★ {v?.rating ?? 0} ({v?.reviewsCount ?? 0})
          </div>
        </div>
      ),
    },
    {
      key: 'totalPrice',
      label: 'Price & Brands',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">
            {row.requirement?.type === 'om' && row.monthlyPrice
              ? `₹${Number(row.monthlyPrice).toLocaleString('en-IN')}/mo`
              : `₹${Number(val || 0).toLocaleString('en-IN')}`}
          </div>
          <div className="admin-cell-sub">
            {row.requirement?.type === 'om'
              ? `${row.amcVisits || 0} visits/yr`
              : [row.panelBrand, row.inverterBrand, row.cableBrand, row.batteryBrand].filter(Boolean).join(' · ') || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'requirement',
      label: 'Bidding Deadline',
      render: (req) => {
        if (!req?.biddingDeadline) return '—';
        const d = new Date(req.biddingDeadline);
        const passed = d.getTime() <= Date.now();
        return (
          <div style={passed ? { color: 'var(--ap-danger-dark)' } : undefined}>
            <div>{d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
            <div className="admin-cell-sub" style={passed ? { color: 'var(--ap-danger)' } : undefined}>
              {passed ? 'Expired' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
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
          onClick={() => navigate(`/admin/bids/${row.id}`)}
        >
          Review
        </button>
      ),
    },
  ];

  return (
    <AdminLayout title="Bid Verification Queue">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Vendor Bids Verification</h2>
            {summary && (
              <div className="admin-pill-group">
                <span className="admin-pill admin-pill--lg">
                  {summary.pendingCount} pending
                </span>
                <span className="admin-pill admin-pill--lg admin-pill--ok">
                  {summary.verifiedCount} live
                </span>
                <span className="admin-pill admin-pill--lg admin-pill--danger">
                  {summary.rejectedCount} rejected
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="admin-chips" role="group" aria-label="Quick bid status filter">
          {QUICK_STATUS.map((o) => (
            <button
              key={o.value}
              type="button"
              className={`admin-chip${status === o.value ? ' is-active' : ''}`}
              aria-pressed={status === o.value}
              onClick={() => applyStatus(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="admin-filters" role="search">
          <CustomDropdown
            placeholder="Status"
            value={status}
            onChange={(val) => applyStatus(val)}
            options={STATUS_OPTIONS}
          />

          <CustomDropdown
            placeholder="All Categories"
            value={type}
            onChange={(val) => { setType(val); setPage(1); }}
            options={TYPE_OPTIONS}
          />

          <CustomDropdown
            placeholder="All Property Types"
            value={propertyType}
            onChange={(val) => { setPropertyType(val); setPage(1); }}
            options={PROPERTY_OPTIONS}
          />

          <input
            type="search"
            className="admin-input admin-input--grow"
            placeholder="Search requirement, vendor, brand..."
            aria-label="Search bids"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />

          <button type="submit" className="admin-btn-primary">
            Search
          </button>

          {hasExtraFilters && (
            <button type="button" className="admin-btn-secondary" onClick={handleReset}>
              Clear
            </button>
          )}
        </form>

        <DataTable
          columns={columns}
          data={items}
          loading={loading}
          error={error}
          search={false}
          emptyMessage="No bids found for the selected filter."
          pagination={pagination}
          onPageChange={setPage}
        />
      </div>
    </AdminLayout>
  );
}
