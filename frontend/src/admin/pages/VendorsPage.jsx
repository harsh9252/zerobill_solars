import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import { getVendors } from '../../api/admin.js';
import '../styles/AdminPage.css';

const KYC_STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'correction_requested', label: 'Correction Requested' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'draft', label: 'Draft' },
  { value: 'suspended', label: 'Suspended' },
];

const QUICK_STATUS = [
  { value: '', label: 'All' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Under review' },
  { value: 'correction_requested', label: 'Correction requested' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'suspended', label: 'Suspended' },
];

export default function VendorsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [vendors, setVendors] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 });
  const [kycStatus, setKycStatus] = useState(() => searchParams.get('kyc_status') || '');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchVendors = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getVendors({
        kyc_status: kycStatus,
        search,
        page,
        limit: 10,
      });
      setVendors(data?.items || []);
      setPagination(data?.pagination || { page: 1, limit: 10, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load vendors');
      setVendors([]);
    } finally {
      setLoading(false);
    }
  }, [kycStatus, search, page]);

  useEffect(() => {
    fetchVendors();
  }, [fetchVendors]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const applyStatus = (next) => {
    setKycStatus(next);
    setPage(1);
    if (next) setSearchParams({ kyc_status: next });
    else setSearchParams({});
  };

  const columns = [
    {
      key: 'company_name',
      label: 'Company',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">{val || 'Unnamed Vendor'}</div>
          <div className="admin-cell-sub">
            {row.vendor_type ? row.vendor_type.toUpperCase() : '—'} • ID #{row.id}
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      label: 'Contact',
      render: (val, row) => (
        <div>
          <div>{val || '—'}</div>
          <div className="admin-cell-sub">{row.business_email || '—'}</div>
        </div>
      ),
    },
    {
      key: 'gst_number',
      label: 'GST / Location',
      render: (val, row) => (
        <div>
          <div>{val || 'No GST'}</div>
          <div className="admin-cell-sub">
            {[row.city, row.state].filter(Boolean).join(', ') || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'documents_count',
      label: 'Docs',
      render: (val) => `${val ?? 0}`,
    },
    {
      key: 'kyc_status',
      label: 'KYC Status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'actions',
      label: 'Action',
      render: (_, row) => (
        <button
          type="button"
          className="admin-btn-primary admin-btn-sm"
          onClick={() => navigate(`/admin/vendors/${row.id}`)}
        >
          Review
        </button>
      ),
    },
  ];

  return (
    <AdminLayout title="Vendors & KYC">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Vendors &amp; KYC Review</h2>
          </div>
        </div>

        <div className="admin-chips" role="group" aria-label="Quick KYC status filter">
          {QUICK_STATUS.map((o) => (
            <button
              key={o.value || 'all'}
              type="button"
              className={`admin-chip${kycStatus === o.value ? ' is-active' : ''}`}
              aria-pressed={kycStatus === o.value}
              onClick={() => applyStatus(o.value)}
            >
              {o.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="admin-filters">
          <CustomDropdown
            placeholder="All Statuses"
            value={kycStatus}
            onChange={(val) => applyStatus(val)}
            options={KYC_STATUS_OPTIONS}
          />

          <input
            type="text"
            className="admin-input admin-input--grow"
            placeholder="Search company, phone, GST, city..."
            aria-label="Search vendors"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />

          <button type="submit" className="admin-btn-primary">
            Search
          </button>
        </form>

        <DataTable
          columns={columns}
          data={vendors}
          loading={loading}
          error={error}
          search={false}
          pagination={pagination}
          onPageChange={(nextPage) => setPage(nextPage)}
          emptyMessage="No vendors match the selected filters."
        />
      </div>
    </AdminLayout>
  );
}