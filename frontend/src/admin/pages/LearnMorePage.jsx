import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import Toast from '../components/Toast.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { getLearnMoreContent, updateLearnMoreContent } from '../../api/admin.js';
import '../styles/AdminPage.css';

const TYPE_LABELS = {
  on_grid: 'On-Grid Solar',
  off_grid: 'Off-Grid Solar',
  hybrid: 'Hybrid Solar',
};

export default function LearnMorePage() {
  const [items, setItems] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingKey, setSavingKey] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchContent = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getLearnMoreContent();
      const list = Array.isArray(data) ? data : [];
      setItems(list);
      const next = {};
      list.forEach((row) => {
        next[row.system_type] = {
          title: row.title || '',
          body: row.body || '',
        };
      });
      setDrafts(next);
    } catch (err) {
      setError(err.message || 'Failed to load Learn More content');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  const handleSave = async (systemType) => {
    const draft = drafts[systemType] || {};
    if (!draft.title?.trim() || !draft.body?.trim()) {
      setToast({ message: 'Title and body are required.', type: 'error' });
      return;
    }

    try {
      setSavingKey(systemType);
      await updateLearnMoreContent(systemType, {
        title: draft.title.trim(),
        body: draft.body.trim(),
      });
      setToast({ message: `Saved "${TYPE_LABELS[systemType] || systemType}" content.`, type: 'success' });
      await fetchContent();
    } catch (err) {
      setToast({ message: err.message || 'Failed to save Learn More content', type: 'error' });
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <AdminLayout title="Learn More Content">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Learn More Explainers</h2>
            {!loading && !error && (
              <span className="admin-section__meta">
                <strong>{items.length}</strong> system guides
              </span>
            )}
          </div>
          <button type="button" className="admin-btn-secondary" onClick={fetchContent} disabled={loading}>
            Refresh
          </button>
        </div>

        {error && <div className="admin-error" role="alert">{error}</div>}

        {loading ? (
          <p className="admin-loading">Loading Learn More content…</p>
        ) : items.length === 0 ? (
          <EmptyState title="No Learn More entries" message="No system type explainers configured yet." />
        ) : (
          <div className="admin-kv-stack">
            {items.map((row) => {
              const draft = drafts[row.system_type] || { title: '', body: '' };
              const isDirty = draft.title !== (row.title || '') || draft.body !== (row.body || '');

              return (
                <section key={row.system_type} className="admin-section">
                  <div className="admin-section__head">
                    <h3 className="admin-section__title">{TYPE_LABELS[row.system_type] || row.system_type}</h3>
                    <span className="admin-pill admin-pill--info">{row.system_type}</span>
                  </div>

                  <div className="admin-form-grid">
                    <div className="admin-form-group admin-form-group--full">
                      <label htmlFor={`lm-title-${row.system_type}`}>Title</label>
                      <input
                        id={`lm-title-${row.system_type}`}
                        type="text"
                        className="admin-input"
                        value={draft.title}
                        onChange={(e) =>
                          setDrafts((p) => ({
                            ...p,
                            [row.system_type]: { ...draft, title: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="admin-form-group admin-form-group--full">
                      <label htmlFor={`lm-body-${row.system_type}`}>Explainer Text (separate paragraphs with blank line)</label>
                      <textarea
                        id={`lm-body-${row.system_type}`}
                        rows={5}
                        className="admin-input"
                        value={draft.body}
                        onChange={(e) =>
                          setDrafts((p) => ({
                            ...p,
                            [row.system_type]: { ...draft, body: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="admin-note-form__row" style={{ marginTop: 12, justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className={isDirty ? 'admin-btn-primary' : 'admin-btn-secondary'}
                      disabled={savingKey === row.system_type || !isDirty}
                      onClick={() => handleSave(row.system_type)}
                    >
                      {savingKey === row.system_type ? 'Saving…' : isDirty ? 'Save Changes' : 'Saved'}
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
