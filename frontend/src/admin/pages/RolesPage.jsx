import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import { getRoles, getRoleById } from '../../api/admin.js';
import '../styles/AdminPage.css';

const titleCase = (value) =>
  String(value || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

// "vendors.view" or "vendors:view" -> "vendors"; anything without a separator -> "general"
const groupOf = (code) => {
  const str = String(code || '');
  return /[.:]/.test(str) ? str.split(/[.:]/)[0].replace(/_/g, ' ') : 'general';
};

export default function RolesPage() {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRole, setSelectedRole] = useState(null);
  const [selectedRoleDetails, setSelectedRoleDetails] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [filter, setFilter] = useState('');

  // Ignore responses from a role the user has already clicked away from
  const latestRequest = useRef(0);

  const fetchRoleDetails = useCallback(async (roleId) => {
    const requestId = ++latestRequest.current;
    try {
      setDetailLoading(true);
      setDetailError(null);
      const detailedRole = await getRoleById(roleId);
      if (requestId !== latestRequest.current) return;
      setSelectedRoleDetails(detailedRole?.data || detailedRole);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setSelectedRoleDetails(null);
      setDetailError(err.message || 'Failed to load permissions for this role');
    } finally {
      if (requestId === latestRequest.current) setDetailLoading(false);
    }
  }, []);

  const fetchRoles = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getRoles();
      // Handle both array and object responses
      const rolesArray = Array.isArray(data) ? data : data?.roles || [];
      setRoles(rolesArray);
      setError(null);

      if (rolesArray.length > 0) {
        setSelectedRole(rolesArray[0]);
        fetchRoleDetails(rolesArray[0].id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load roles');
      setRoles([]);
    } finally {
      setLoading(false);
    }
  }, [fetchRoleDetails]);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  const handleSelectRole = (role) => {
    if (role.id === selectedRole?.id) return;
    setSelectedRole(role);
    setSelectedRoleDetails(null);
    setFilter('');
    fetchRoleDetails(role.id);
  };

  const rolePermissions = selectedRoleDetails?.permissions || [];

  const groups = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const visible = q
      ? rolePermissions.filter(
        (p) =>
          String(p.code || '').toLowerCase().includes(q) ||
          String(p.description || '').toLowerCase().includes(q)
      )
      : rolePermissions;

    const map = new Map();
    visible.forEach((p) => {
      const key = groupOf(p.code);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(p);
    });
    return { visibleCount: visible.length, entries: [...map.entries()] };
  }, [rolePermissions, filter]);

  return (
    <AdminLayout title="Roles & Permissions">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Roles &amp; permissions</h2>
            {!loading && !error && (
              <span className="admin-section__meta">
                <strong>{roles.length}</strong> {roles.length === 1 ? 'role' : 'roles'}
              </span>
            )}
          </div>
        </div>

        {loading && <p className="admin-loading">Loading roles…</p>}

        {!loading && error && (
          <div className="admin-error" role="alert">
            {error}{' '}
            <button type="button" className="admin-btn-secondary admin-btn-sm" onClick={fetchRoles}>
              Try again
            </button>
          </div>
        )}

        {!loading && !error && roles.length === 0 && (
          <p className="admin-muted">No roles have been set up yet.</p>
        )}

        {!loading && !error && roles.length > 0 && (
          <div className="admin-roles">
            <section className="admin-section" aria-label="Roles">
              <div className="admin-section__head">
                <h3 className="admin-section__title">Roles</h3>
              </div>
              <ul className="admin-roles__list">
                {roles.map((role) => (
                  <li key={role.id}>
                    <button
                      type="button"
                      className={`admin-role-item${selectedRole?.id === role.id ? ' is-active' : ''}`}
                      aria-pressed={selectedRole?.id === role.id}
                      onClick={() => handleSelectRole(role)}
                    >
                      {titleCase(role.name)}
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="admin-section" aria-label="Permissions">
              <div className="admin-section__head">
                <h3 className="admin-section__title">
                  {selectedRole ? `${titleCase(selectedRole.name)} permissions` : 'Permissions'}
                </h3>
                {!detailLoading && !detailError && (
                  <span className="admin-section__meta">
                    <strong>{rolePermissions.length}</strong>{' '}
                    {rolePermissions.length === 1 ? 'permission' : 'permissions'}
                  </span>
                )}
              </div>

              {selectedRole?.description && (
                <p className="admin-muted" style={{ marginBottom: 14 }}>
                  {selectedRole.description}
                </p>
              )}

              {detailLoading && <p className="admin-loading">Loading permissions…</p>}

              {!detailLoading && detailError && (
                <div className="admin-error" role="alert">
                  {detailError}{' '}
                  <button
                    type="button"
                    className="admin-btn-secondary admin-btn-sm"
                    onClick={() => fetchRoleDetails(selectedRole.id)}
                  >
                    Try again
                  </button>
                </div>
              )}

              {!detailLoading && !detailError && rolePermissions.length === 0 && (
                <p className="admin-muted">This role has no permissions assigned.</p>
              )}

              {!detailLoading && !detailError && rolePermissions.length > 0 && (
                <>
                  <div className="admin-filters">
                    <input
                      type="search"
                      className="admin-input admin-input--grow"
                      aria-label="Filter permissions"
                      placeholder="Filter permissions"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    />
                  </div>

                  {groups.visibleCount === 0 ? (
                    <p className="admin-muted">No permissions match “{filter.trim()}”.</p>
                  ) : (
                    groups.entries.map(([group, perms]) => (
                      <div key={group} className="admin-perm-group">
                        <h4 className="admin-perm-group__title">
                          {group} ({perms.length})
                        </h4>
                        <div className="admin-perm-grid">
                          {perms.map((perm) => (
                            <div key={perm.id ?? perm.code} className="admin-perm">
                              <div className="admin-perm__code">{perm.code}</div>
                              {perm.description && (
                                <div className="admin-perm__desc">{perm.description}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}