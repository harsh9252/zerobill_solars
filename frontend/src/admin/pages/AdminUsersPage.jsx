import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import Toast from '../components/Toast.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import {
  getAdminUsers,
  getRoles,
  createAdminUser,
  updateAdminUserStatus,
} from '../../api/admin.js';
import '../styles/AdminUsersPage.css';

const EMPTY_FORM = { email: '', full_name: '', roleId: '' };

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
};

const initialsOf = (name, email) => {
  const source = (name || email || '').trim();
  if (!source) return '#';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length > 1) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
};

const titleCase = (value) =>
  String(value || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [createdCreds, setCreatedCreds] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const filters = statusFilter ? { status: statusFilter } : {};
      const [usersData, rolesData] = await Promise.all([
        getAdminUsers(filters),
        getRoles().catch(() => []),
      ]);

      const usersList = Array.isArray(usersData) ? usersData : usersData?.users || [];
      const rolesList = Array.isArray(rolesData) ? rolesData : rolesData?.roles || [];
      setUsers(usersList);
      setRoles(rolesList);
      setError(null);
    } catch (err) {
      setError(err.message || 'Failed to load admin users');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const toggleForm = () => {
    setShowForm((open) => {
      const next = !open;
      if (next) {
        setFormData({
          email: '',
          full_name: '',
          roleId: roles[0]?.id ? String(roles[0].id) : '',
        });
      }
      return next;
    });
    setFormError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const email = formData.email.trim();
    const fullName = formData.full_name.trim();
    const roleId = Number(formData.roleId || roles[0]?.id);

    if (!email || !fullName || !roleId) {
      setFormError('Full name, email, and role are required.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);
      const res = await createAdminUser({
        email,
        full_name: fullName,
        role_ids: [roleId],
      });
      setCreatedCreds({
        email: res?.email || email,
        tempPassword: res?.tempPassword || '',
      });
      setFormData(EMPTY_FORM);
      setShowForm(false);
      setToast({ message: `Admin user ${email} created.`, type: 'success' });
      await fetchData();
    } catch (err) {
      setFormError(err.message || 'Failed to create user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmStatus = async () => {
    if (!confirmState) return;
    try {
      setStatusUpdating(true);
      await updateAdminUserStatus(confirmState.user.id, confirmState.nextStatus);
      setToast({
        message: `${confirmState.user.email} marked as ${confirmState.nextStatus}.`,
        type: 'success',
      });
      setConfirmState(null);
      await fetchData();
    } catch (err) {
      setToast({ message: err.message || 'Failed to update user status', type: 'error' });
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleCopyPassword = async () => {
    if (!createdCreds?.tempPassword) return;
    try {
      await navigator.clipboard.writeText(createdCreds.tempPassword);
      setToast({ message: 'Temporary password copied to clipboard.', type: 'success' });
    } catch {
      setToast({ message: 'Copy manually from the banner.', type: 'warning' });
    }
  };

  return (
    <AdminLayout title="Admin Users">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Admin users</h2>
            {!loading && !error && (
              <span className="admin-section__meta">
                <strong>{users.length}</strong> {users.length === 1 ? 'user' : 'users'}
              </span>
            )}
          </div>
          <button
            type="button"
            className={showForm ? 'admin-btn-secondary' : 'admin-btn-primary'}
            onClick={toggleForm}
          >
            {showForm ? 'Cancel' : '+ Add admin user'}
          </button>
        </div>

        <div className="admin-chips" role="group" aria-label="Filter admin users by status">
          {[
            { value: '', label: 'All' },
            { value: 'active', label: 'Active' },
            { value: 'suspended', label: 'Suspended' },
            { value: 'deactivated', label: 'Deactivated' },
          ].map((opt) => (
            <button
              key={opt.value || 'all'}
              type="button"
              className={`admin-chip${statusFilter === opt.value ? ' is-active' : ''}`}
              aria-pressed={statusFilter === opt.value}
              onClick={() => setStatusFilter(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {createdCreds?.tempPassword && (
          <div className="admin-temp-pass" role="status">
            <div>
              <strong>Temporary password for {createdCreds.email}:</strong>{' '}
              <code>{createdCreds.tempPassword}</code>
            </div>
            <div className="admin-header-actions">
              <button
                type="button"
                className="admin-btn-secondary admin-btn-sm"
                onClick={handleCopyPassword}
              >
                Copy password
              </button>
              <button
                type="button"
                className="admin-btn-secondary admin-btn-sm"
                onClick={() => setCreatedCreds(null)}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="admin-error" role="alert">
            {error}
          </div>
        )}

        {showForm && (
          <form onSubmit={handleSubmit} className="admin-form">
            {formError && (
              <div className="admin-error" role="alert">
                {formError}
              </div>
            )}

            <div className="admin-form-grid">
              <div className="admin-form-group">
                <label htmlFor="admin-user-name">Full name</label>
                <input
                  id="admin-user-name"
                  type="text"
                  placeholder="Priya Sharma"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  required
                  autoFocus
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="admin-user-email">Work email</label>
                <input
                  id="admin-user-email"
                  type="email"
                  placeholder="name@zerobillenergy.com"
                  autoComplete="off"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div className="admin-form-group">
                <CustomDropdown
                  label="Role"
                  placeholder="Select role"
                  value={String(formData.roleId || roles[0]?.id || '')}
                  onChange={(val) => setFormData({ ...formData, roleId: val })}
                  options={roles.map((r) => ({
                    value: String(r.id),
                    label: titleCase(r.name),
                  }))}
                />
              </div>

              <div className="admin-form-group">
                <button
                  type="submit"
                  disabled={submitting || roles.length === 0}
                  className="admin-btn-primary"
                >
                  {submitting ? 'Creating…' : 'Create admin user'}
                </button>
              </div>
            </div>
          </form>
        )}

        {loading ? (
          <p className="admin-loading">Loading admin users…</p>
        ) : users.length === 0 && !error ? (
          <p className="admin-muted">
            No admin users match the selected view. Use &ldquo;Add admin user&rdquo; to invite one.
          </p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Roles</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const roleNames = user.role_names
                    ? String(user.role_names).split(',').filter(Boolean)
                    : user.role
                      ? [titleCase(user.role)]
                      : ['Admin'];

                  return (
                    <tr key={user.id ?? user.email}>
                      <td>
                        <div className="admin-customer">
                          <span className="admin-customer__avatar" aria-hidden="true">
                            {initialsOf(user.full_name, user.email)}
                          </span>
                          <div className="admin-customer__info">
                            <span className="admin-cell-title">
                              {user.full_name || user.email}
                            </span>
                            {user.full_name && (
                              <span className="admin-cell-sub">{user.email}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="admin-pill-group">
                          {roleNames.map((rn) => (
                            <span key={rn} className="admin-tag">
                              {titleCase(rn)}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={user.status || 'active'} />
                      </td>
                      <td>{formatDate(user.created_at)}</td>
                      <td>
                        {user.status === 'active' ? (
                          <button
                            type="button"
                            className="admin-btn-danger-outline admin-btn-sm"
                            onClick={() =>
                              setConfirmState({ user, nextStatus: 'suspended' })
                            }
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="admin-btn-primary admin-btn-sm"
                            onClick={() =>
                              setConfirmState({ user, nextStatus: 'active' })
                            }
                          >
                            Activate
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <ConfirmModal
          isOpen={Boolean(confirmState)}
          title={
            confirmState?.nextStatus === 'suspended'
              ? 'Suspend admin user'
              : 'Activate admin user'
          }
          message={
            confirmState?.nextStatus === 'suspended'
              ? `Suspend ${confirmState.user.email}? They will no longer be able to sign in.`
              : `Re-activate ${confirmState?.user?.email}?`
          }
          confirmText={confirmState?.nextStatus === 'suspended' ? 'Suspend' : 'Activate'}
          variant={confirmState?.nextStatus === 'suspended' ? 'danger' : 'default'}
          loading={statusUpdating}
          onConfirm={handleConfirmStatus}
          onCancel={() => setConfirmState(null)}
        />

        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast({ message: '', type: 'success' })}
        />
      </div>
    </AdminLayout>
  );
}
