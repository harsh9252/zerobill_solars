import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import Toast from '../components/Toast.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { getCmsPages, updateCmsPage } from '../../api/admin.js';
import { formatDateTime } from '../../utils/formatters.js';
import '../styles/AdminPage.css';

export default function CmsPagesPage() {
  const [pages, setPages] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingSlug, setSavingSlug] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchPages = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getCmsPages();
      const list = Array.isArray(data) ? data : [];
      setPages(list);
      const next = {};
      list.forEach((p) => {
        next[p.slug] = { title: p.title || '', body: p.body || '' };
      });
      setDrafts(next);
    } catch (err) {
      setError(err.message || 'Failed to load CMS pages');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPages();
  }, [fetchPages]);

  const handleSave = async (slug) => {
    const draft = drafts[slug] || {};
    if (!draft.title?.trim() || !draft.body?.trim()) {
      setToast({ message: 'Page title and body are required.', type: 'error' });
      return;
    }

    try {
      setSavingSlug(slug);
      await updateCmsPage(slug, {
        title: draft.title.trim(),
        body: draft.body.trim(),
      });
      setToast({ message: `Updated CMS page "${slug}".`, type: 'success' });
      await fetchPages();
    } catch (err) {
      setToast({ message: err.message || 'Failed to update CMS page', type: 'error' });
    } finally {
      setSavingSlug(null);
    }
  };

  return (
    <AdminLayout title="CMS Pages">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>CMS Pages</h2>
            {!loading && !error && (
              <span className="admin-section__meta">
                <strong>{pages.length}</strong> pages
              </span>
            )}
          </div>
          <button type="button" className="admin-btn-secondary" onClick={fetchPages} disabled={loading}>
            Refresh
          </button>
        </div>

        {error && <div className="admin-error" role="alert">{error}</div>}

        {loading ? (
          <p className="admin-loading">Loading CMS pages…</p>
        ) : pages.length === 0 ? (
          <EmptyState title="No CMS pages" message="No CMS pages found." />
        ) : (
          <div className="admin-kv-stack">
            {pages.map((page) => {
              const draft = drafts[page.slug] || { title: '', body: '' };
              const isDirty = draft.title !== (page.title || '') || draft.body !== (page.body || '');

              return (
                <section key={page.slug} className="admin-section">
                  <div className="admin-section__head">
                    <div>
                      <h3 className="admin-section__title">{page.title || page.slug}</h3>
                      <div className="admin-cell-sub">
                        Slug: <code>{page.slug}</code> • Updated: {formatDateTime(page.updated_at)}
                      </div>
                    </div>
                  </div>

                  <div className="admin-form-grid">
                    <div className="admin-form-group admin-form-group--full">
                      <label htmlFor={`cms-title-${page.slug}`}>Page Title</label>
                      <input
                        id={`cms-title-${page.slug}`}
                        type="text"
                        className="admin-input"
                        value={draft.title}
                        onChange={(e) =>
                          setDrafts((p) => ({
                            ...p,
                            [page.slug]: { ...draft, title: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="admin-form-group admin-form-group--full">
                      <label htmlFor={`cms-body-${page.slug}`}>Page Content</label>
                      <textarea
                        id={`cms-body-${page.slug}`}
                        rows={7}
                        className="admin-input"
                        value={draft.body}
                        onChange={(e) =>
                          setDrafts((p) => ({
                            ...p,
                            [page.slug]: { ...draft, body: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="admin-note-form__row" style={{ marginTop: 12, justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className={isDirty ? 'admin-btn-primary' : 'admin-btn-secondary'}
                      disabled={savingSlug === page.slug || !isDirty}
                      onClick={() => handleSave(page.slug)}
                    >
                      {savingSlug === page.slug ? 'Saving…' : isDirty ? 'Save Page' : 'Saved'}
                    </button>
                  </div>
                </section>
              );
            })}
          </div>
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
