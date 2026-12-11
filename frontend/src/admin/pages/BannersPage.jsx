import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Toast from '../components/Toast.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';

const PLACEMENT_OPTIONS = [
  { value: 'homepage', label: 'Homepage' },
  { value: 'dashboard', label: 'Customer Dashboard' },
  { value: 'vendor-dashboard', label: 'Vendor Dashboard' },
  { value: 'subsidy', label: 'Subsidy Info' },
];

const AUDIENCE_OPTIONS = [
  { value: 'all', label: 'All Users' },
  { value: 'customer', label: 'Customers Only' },
  { value: 'vendor', label: 'Vendors Only' },
];
import {
  getBanners,
  createBanner,
  updateBanner,
  deleteBanner,
} from '../../api/admin.js';
import '../styles/AdminPage.css';

const EMPTY_BANNER = {
  placement: 'homepage',
  title: '',
  body: '',
  audience: 'all',
  is_active: true,
  is_dismissible: true,
};

export default function BannersPage() {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createData, setCreateData] = useState(EMPTY_BANNER);
  const [submitting, setSubmitting] = useState(false);

  const [editingBanner, setEditingBanner] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchBanners = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getBanners();
      const bannersArray = Array.isArray(data) ? data : data?.banners || [];
      setBanners(bannersArray);
    } catch (err) {
      setError(err.message || 'Failed to load banners');
      setBanners([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  useEffect(() => {
    if (!editingBanner) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) {
        setEditingBanner(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingBanner, submitting]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await createBanner({
        placement: createData.placement,
        title: createData.title.trim() || undefined,
        body: createData.body.trim() || undefined,
        audience: createData.audience,
        is_active: createData.is_active,
        is_dismissible: createData.is_dismissible,
      });
      setCreateData(EMPTY_BANNER);
      setShowCreateForm(false);
      setToast({ message: 'Banner created.', type: 'success' });
      await fetchBanners();
    } catch (err) {
      setToast({ message: err.message || 'Failed to create banner', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingBanner) return;
    try {
      setSubmitting(true);
      await updateBanner(editingBanner.id, {
        title: editingBanner.title?.trim() || undefined,
        body: editingBanner.body?.trim() || '',
        audience: editingBanner.audience,
        is_active: Boolean(editingBanner.is_active),
        is_dismissible: Boolean(editingBanner.is_dismissible),
      });
      setEditingBanner(null);
      setToast({ message: 'Banner updated.', type: 'success' });
      await fetchBanners();
    } catch (err) {
      setToast({ message: err.message || 'Failed to update banner', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setSubmitting(true);
      await deleteBanner(deleteTarget.id);
      setDeleteTarget(null);
      setToast({ message: 'Banner deleted.', type: 'success' });
      await fetchBanners();
    } catch (err) {
      setToast({ message: err.message || 'Failed to delete banner', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout title="Banners">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Announcement Banners</h2>
            {!loading && !error && (
              <span className="admin-section__meta">
                <strong>{banners.length}</strong> {banners.length === 1 ? 'banner' : 'banners'}
              </span>
            )}
          </div>
          <button
            type="button"
            className={showCreateForm ? 'admin-btn-secondary' : 'admin-btn-primary'}
            onClick={() => setShowCreateForm((v) => !v)}
          >
            {showCreateForm ? 'Cancel' : '+ Add Banner'}
          </button>
        </div>

        {error && (
          <div className="admin-error" role="alert">
            {error}
          </div>
        )}

        {showCreateForm && (
          <form onSubmit={handleCreate} className="admin-form">
            <div className="admin-form-grid">
              <div className="admin-form-group">
                <CustomDropdown
                  label="Placement"
                  value={createData.placement}
                  onChange={(val) => setCreateData({ ...createData, placement: val })}
                  options={PLACEMENT_OPTIONS}
                />
              </div>

              <div className="admin-form-group">
                <CustomDropdown
                  label="Audience"
                  value={createData.audience}
                  onChange={(val) => setCreateData({ ...createData, audience: val })}
                  options={AUDIENCE_OPTIONS}
                />
              </div>

              <div className="admin-form-group admin-form-group--full">
                <label htmlFor="banner-title">Title *</label>
                <input
                  id="banner-title"
                  type="text"
                  placeholder="e.g., PM Surya Ghar Subsidy Update"
                  value={createData.title}
                  onChange={(e) => setCreateData({ ...createData, title: e.target.value })}
                  required
                />
              </div>

              <div className="admin-form-group admin-form-group--full">
                <label htmlFor="banner-body">Message / Description</label>
                <textarea
                  id="banner-body"
                  rows="3"
                  placeholder="Enter announcement text shown to users..."
                  value={createData.body}
                  onChange={(e) => setCreateData({ ...createData, body: e.target.value })}
                />
              </div>
            </div>

            <div
              className="admin-note-form__row"
              style={{ marginTop: 14 }}
            >
              <div className="admin-pill-group">
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={createData.is_active}
                    onChange={(e) =>
                      setCreateData({ ...createData, is_active: e.target.checked })
                    }
                  />
                  Active immediately
                </label>
                <label className="admin-check" style={{ marginLeft: 12 }}>
                  <input
                    type="checkbox"
                    checked={createData.is_dismissible}
                    onChange={(e) =>
                      setCreateData({ ...createData, is_dismissible: e.target.checked })
                    }
                  />
                  Dismissible
                </label>
              </div>

              <button
                type="submit"
                className="admin-btn-primary"
                disabled={submitting}
              >
                {submitting ? 'Creating…' : 'Create Banner'}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="admin-loading">Loading banners…</p>
        ) : banners.length === 0 ? (
          <EmptyState
            title="No banners configured"
            message="Create an announcement banner to display notices on customer or vendor dashboards."
            action={() => setShowCreateForm(true)}
            actionText="Create first banner"
          />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Banner</th>
                  <th>Placement</th>
                  <th>Audience</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {banners.map((banner) => (
                  <tr key={banner.id}>
                    <td>
                      <div className="admin-cell-title">{banner.title || 'Untitled Banner'}</div>
                      {banner.body && (
                        <div className="admin-cell-sub">{banner.body}</div>
                      )}
                    </td>
                    <td className="admin-cap">{banner.placement}</td>
                    <td className="admin-cap">{banner.audience}</td>
                    <td>
                      <StatusBadge status={banner.is_active ? 'active' : 'inactive'} />
                    </td>
                    <td>
                      <div className="admin-header-actions">
                        <button
                          type="button"
                          className="admin-btn-secondary admin-btn-sm"
                          onClick={() =>
                            setEditingBanner({
                              ...banner,
                              is_active: Boolean(banner.is_active),
                              is_dismissible: Boolean(banner.is_dismissible),
                            })
                          }
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-btn-danger-outline admin-btn-sm"
                          onClick={() => setDeleteTarget(banner)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Edit Banner Modal */}
        {editingBanner && (
          <div
            className="admin-modal-overlay"
            onClick={() => !submitting && setEditingBanner(null)}
            role="presentation"
          >
            <form
              className="admin-modal"
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleUpdate}
            >
              <h3 className="admin-modal__title">Edit Banner</h3>

              <div className="admin-form-group">
                <label htmlFor="edit-banner-title">Title</label>
                <input
                  id="edit-banner-title"
                  type="text"
                  value={editingBanner.title || ''}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, title: e.target.value })
                  }
                  required
                />
              </div>

              <div className="admin-form-group">
                <label htmlFor="edit-banner-body">Message</label>
                <textarea
                  id="edit-banner-body"
                  rows={3}
                  value={editingBanner.body || ''}
                  onChange={(e) =>
                    setEditingBanner({ ...editingBanner, body: e.target.value })
                  }
                />
              </div>

              <div className="admin-form-group">
                <CustomDropdown
                  label="Audience"
                  value={editingBanner.audience || 'all'}
                  onChange={(val) =>
                    setEditingBanner({ ...editingBanner, audience: val })
                  }
                  options={AUDIENCE_OPTIONS}
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={Boolean(editingBanner.is_active)}
                    onChange={(e) =>
                      setEditingBanner({ ...editingBanner, is_active: e.target.checked })
                    }
                  />
                  Banner is active
                </label>
              </div>

              <div className="admin-form-group">
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={Boolean(editingBanner.is_dismissible)}
                    onChange={(e) =>
                      setEditingBanner({
                        ...editingBanner,
                        is_dismissible: e.target.checked,
                      })
                    }
                  />
                  Allow users to dismiss
                </label>
              </div>

              <div className="admin-modal__actions">
                <button
                  type="button"
                  className="admin-btn-secondary"
                  onClick={() => setEditingBanner(null)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        )}

        <ConfirmModal
          isOpen={Boolean(deleteTarget)}
          title="Delete banner"
          message={`Delete "${deleteTarget?.title || 'this banner'}"? It will be removed from all user placements immediately.`}
          confirmText="Delete"
          variant="danger"
          loading={submitting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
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
