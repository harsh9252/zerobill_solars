import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import Toast from '../components/Toast.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'deactivated', label: 'Deactivated' },
];
import {
  getCustomers,
  getCustomerById,
  suspendCustomer,
  activateCustomer,
} from '../../api/admin.js';
import '../styles/AdminPage.css';

const PAGE_SIZE = 10;

/* ---------- helpers ---------- */

const displayName = (c) =>
  c?.full_name || c?.company_name || c?.phone || (c?.id ? `Customer #${c.id}` : 'Customer');

const initialsOf = (c) => {
  const source = c?.full_name || c?.company_name || '';
  const parts = source.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '#';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
};

const formatDateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const formatLocation = (c) => [c?.city, c?.state].filter(Boolean).join(', ');

/* ---------- small presentational pieces ---------- */

function Avatar({ customer }) {
  return (
    <span className="admin-customer__avatar" aria-hidden="true">
      {initialsOf(customer)}
    </span>
  );
}

function DetailSection({ title, count, emptyText, children }) {
  return (
    <section className="admin-section">
      <div className="admin-section__head">
        <h3 className="admin-section__title">{title}</h3>
        <span className="admin-section__meta">
          <strong>{count}</strong> total
        </span>
      </div>
      {count === 0 ? <p className="admin-empty-note">{emptyText}</p> : children}
    </section>
  );
}

function ActivityModal({ detail, loading, onClose }) {
  const customer = detail.customer || {};
  const requirements = detail.requirements || [];
  const projects = detail.projects || [];
  const sessions = detail.sessions || [];
  const audit = detail.auditHistory || [];

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div
        className="admin-modal admin-modal--wide"
        role="dialog"
        aria-modal="true"
        aria-label={`${displayName(customer)} activity`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="admin-modal__head">
          <div className="admin-modal__who">
            <Avatar customer={customer} />
            <div>
              <h3>{displayName(customer)}</h3>
              <span className="admin-cell-sub admin-cap">
                {customer.account_type || 'individual'} account
              </span>
            </div>
            {customer.status && <StatusBadge status={customer.status} />}
          </div>
          <button
            type="button"
            className="admin-icon-btn"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="admin-modal__body admin-modal__body--left">
          {loading ? (
            <p className="admin-loading">Loading customer activity…</p>
          ) : (
            <>
              <dl className="admin-dl">
                <div className="admin-dl__item">
                  <dt className="admin-dl__label">Phone</dt>
                  <dd className="admin-dl__value">{customer.phone || '—'}</dd>
                </div>
                <div className="admin-dl__item">
                  <dt className="admin-dl__label">Email</dt>
                  <dd className="admin-dl__value">{customer.email || '—'}</dd>
                </div>
                <div className="admin-dl__item">
                  <dt className="admin-dl__label">Location</dt>
                  <dd className="admin-dl__value">{formatLocation(customer) || '—'}</dd>
                </div>
              </dl>

              <DetailSection
                title="Requirements"
                count={requirements.length}
                emptyText="No requirements posted."
              >
                <ul className="admin-list">
                  {requirements.map((r) => (
                    <li key={r.id} className="admin-list__item">
                      <span className="admin-list__main">
                        <span className="admin-list__code">{r.requirement_code || `#${r.id}`}</span>
                        {r.title}
                      </span>
                      <span className="admin-list__status">{r.status}</span>
                    </li>
                  ))}
                </ul>
              </DetailSection>

              <DetailSection title="Projects" count={projects.length} emptyText="No projects yet.">
                <ul className="admin-list">
                  {projects.map((p) => (
                    <li key={p.id} className="admin-list__item">
                      <span className="admin-list__main">
                        <span className="admin-list__code">{p.project_code || `#${p.id}`}</span>
                        {p.title}
                      </span>
                      <span className="admin-list__status">{p.status}</span>
                    </li>
                  ))}
                </ul>
              </DetailSection>

              <DetailSection
                title="Recent sessions"
                count={sessions.length}
                emptyText="No sessions recorded."
              >
                <ul className="admin-timeline">
                  {sessions.map((s) => (
                    <li key={s.id} className="admin-timeline__item">
                      <span className="admin-timeline__dot" />
                      <div className="admin-timeline__top">
                        <strong className="admin-cap">{s.active_role || 'Unknown role'}</strong>
                        <time>{formatDateTime(s.created_at)}</time>
                      </div>
                      <p className="admin-timeline__desc">
                        {s.revoked_at ? `Revoked on ${formatDateTime(s.revoked_at)}` : 'Active'}
                      </p>
                    </li>
                  ))}
                </ul>
              </DetailSection>

              <DetailSection
                title="Admin audit history"
                count={audit.length}
                emptyText="No audit entries."
              >
                <ul className="admin-timeline">
                  {audit.map((a) => (
                    <li key={a.id} className="admin-timeline__item">
                      <span className="admin-timeline__dot" />
                      <div className="admin-timeline__top">
                        <strong className="admin-cap">{String(a.action || '').replace(/_/g, ' ')}</strong>
                        <time>{formatDateTime(a.created_at)}</time>
                      </div>
                    </li>
                  ))}
                </ul>
              </DetailSection>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- page ---------- */

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [confirmState, setConfirmState] = useState(null); // { customer, action: 'suspend'|'activate' }
  const [actionLoading, setActionLoading] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getCustomers({
        status: statusFilter,
        search,
        page,
        limit: PAGE_SIZE,
      });
      setCustomers(data?.items || []);
      setPagination(data?.pagination || { page: 1, limit: PAGE_SIZE, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load customers');
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, page]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleResetFilters = () => {
    setStatusFilter('');
    setSearchInput('');
    setSearch('');
    setPage(1);
  };

  const closeDetail = useCallback(() => setSelectedDetail(null), []);

  const handleViewActivity = async (customer) => {
    try {
      setDetailLoading(true);
      setSelectedDetail({ customer });
      const data = await getCustomerById(customer.id);
      setSelectedDetail({ ...data, customer: data?.customer || customer });
    } catch (err) {
      setToast({ message: err.message || 'Failed to load customer activity', type: 'error' });
      setSelectedDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleConfirmStatus = async () => {
    if (!confirmState) return;
    try {
      setActionLoading(true);
      const { customer, action } = confirmState;
      if (action === 'suspend') {
        await suspendCustomer(customer.id);
        setToast({ message: 'Customer suspended and active sessions revoked.', type: 'success' });
      } else {
        await activateCustomer(customer.id);
        setToast({ message: 'Customer activated.', type: 'success' });
      }
      setConfirmState(null);
      await fetchCustomers();
    } catch (err) {
      setToast({ message: err.message || 'Failed to update customer status', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const hasFilters = Boolean(statusFilter || search || searchInput);

  const columns = [
    {
      key: 'full_name',
      label: 'Customer',
      render: (_, row) => (
        <div className="admin-customer">
          <Avatar customer={row} />
          <div className="admin-customer__info">
            <span className="admin-cell-title">{displayName(row)}</span>
            <span className="admin-cell-sub">
              <span className="admin-cap">{row.account_type || 'individual'}</span> · ID #{row.id}
            </span>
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
          <div className="admin-cell-sub">{row.email || '—'}</div>
        </div>
      ),
    },
    {
      key: 'city',
      label: 'Location',
      render: (_, row) => formatLocation(row) || '—',
    },
    {
      key: 'requirements_count',
      label: 'Activity',
      render: (_, row) => (
        <div>
          <div>{plural(row.requirements_count ?? 0, 'requirement')}</div>
          <div className="admin-cell-sub">{plural(row.projects_count ?? 0, 'project')}</div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (_, row) => (
        <div className="admin-header-actions">
          <button
            type="button"
            className="admin-btn-secondary admin-btn-sm"
            onClick={() => handleViewActivity(row)}
          >
            View activity
          </button>
          {row.status === 'active' ? (
            <button
              type="button"
              className="admin-btn-danger-outline admin-btn-sm"
              onClick={() => setConfirmState({ customer: row, action: 'suspend' })}
            >
              Suspend
            </button>
          ) : (
            <button
              type="button"
              className="admin-btn-primary admin-btn-sm"
              onClick={() => setConfirmState({ customer: row, action: 'activate' })}
            >
              Activate
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AdminLayout title="Customers">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Customers</h2>
          </div>
        </div>

        <form className="admin-filters" onSubmit={handleSearchSubmit} role="search">
          <CustomDropdown
            placeholder="All statuses"
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            options={STATUS_OPTIONS}
          />

          <input
            type="search"
            className="admin-input admin-input--grow"
            aria-label="Search customers"
            placeholder="Search by name, phone, email or city"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />

          <button type="submit" className="admin-btn-primary">
            Search
          </button>

          {hasFilters && (
            <button type="button" className="admin-btn-secondary" onClick={handleResetFilters}>
              Clear
            </button>
          )}

          {!loading && !error && (
            <span className="admin-section__meta admin-filters__count">
              <strong>{pagination.total ?? customers.length}</strong>{' '}
              {(pagination.total ?? customers.length) === 1 ? 'customer' : 'customers'}
            </span>
          )}
        </form>

        <DataTable
          columns={columns}
          data={customers}
          loading={loading}
          error={error}
          search={false}
          pagination={pagination}
          onPageChange={(nextPage) => setPage(nextPage)}
          emptyMessage={
            hasFilters
              ? 'No customers match your filters. Try a different search or clear the filters.'
              : 'No customers yet.'
          }
        />

        <ConfirmModal
          isOpen={Boolean(confirmState)}
          title={confirmState?.action === 'suspend' ? 'Suspend customer' : 'Activate customer'}
          message={
            confirmState?.action === 'suspend'
              ? `Suspend ${displayName(confirmState.customer)}? All active login sessions will be revoked immediately.`
              : `Re-activate ${confirmState ? displayName(confirmState.customer) : 'this customer'}?`
          }
          confirmText={confirmState?.action === 'suspend' ? 'Suspend' : 'Activate'}
          variant={confirmState?.action === 'suspend' ? 'danger' : 'default'}
          loading={actionLoading}
          onConfirm={handleConfirmStatus}
          onCancel={() => setConfirmState(null)}
        />

        {selectedDetail && (
          <ActivityModal detail={selectedDetail} loading={detailLoading} onClose={closeDetail} />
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