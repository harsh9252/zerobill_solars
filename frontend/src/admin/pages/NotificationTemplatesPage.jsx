import React, { useState, useEffect, useCallback, useMemo } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import Toast from '../components/Toast.jsx';
import EmptyState from '../components/EmptyState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { getNotificationTemplates, updateNotificationTemplate } from '../../api/admin.js';
import '../styles/AdminPage.css';

export default function NotificationTemplatesPage() {
  const [templates, setTemplates] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchTemplates = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getNotificationTemplates();
      const list = Array.isArray(data) ? data : [];
      setTemplates(list);
      const next = {};
      list.forEach((t) => {
        next[t.id] = {
          subject: t.subject || '',
          body: t.body || '',
          is_active: Boolean(t.is_active),
        };
      });
      setDrafts(next);
    } catch (err) {
      setError(err.message || 'Failed to load notification templates');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (channelFilter && t.channel !== channelFilter) return false;
      if (!q) return true;
      return (
        String(t.template_key || '').toLowerCase().includes(q) ||
        String(t.subject || '').toLowerCase().includes(q) ||
        String(t.body || '').toLowerCase().includes(q)
      );
    });
  }, [templates, search, channelFilter]);

  const handleSave = async (tpl) => {
    const draft = drafts[tpl.id] || {};
    if (!draft.body?.trim()) {
      setToast({ message: 'Template body cannot be empty.', type: 'error' });
      return;
    }

    try {
      setSavingId(tpl.id);
      await updateNotificationTemplate(tpl.template_key, {
        channel: tpl.channel,
        subject: draft.subject?.trim() || undefined,
        body: draft.body.trim(),
        is_active: Boolean(draft.is_active),
      });
      setToast({ message: `Updated "${tpl.template_key}" (${tpl.channel}).`, type: 'success' });
      await fetchTemplates();
    } catch (err) {
      setToast({ message: err.message || 'Failed to update notification template', type: 'error' });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <AdminLayout title="Notification Templates">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Notification Templates</h2>
            {!loading && !error && (
              <span className="admin-section__meta">
                <strong>{filtered.length}</strong> templates
              </span>
            )}
          </div>
          <button type="button" className="admin-btn-secondary" onClick={fetchTemplates} disabled={loading}>
            Refresh
          </button>
        </div>

        <div className="admin-chips" role="group" aria-label="Filter by channel">
          {['', 'in_app', 'sms', 'email'].map((ch) => (
            <button
              key={ch || 'all'}
              type="button"
              className={`admin-chip${channelFilter === ch ? ' is-active' : ''}`}
              onClick={() => setChannelFilter(ch)}
            >
              {ch ? ch.replace('_', '-').toUpperCase() : 'All Channels'}
            </button>
          ))}
        </div>

        <div className="admin-filters">
          <input
            type="search"
            className="admin-input admin-input--grow"
            placeholder="Search by key, subject, or message body..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {(search || channelFilter) && (
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={() => {
                setSearch('');
                setChannelFilter('');
              }}
            >
              Clear
            </button>
          )}
        </div>

        {error && <div className="admin-error" role="alert">{error}</div>}

        {loading ? (
          <p className="admin-loading">Loading notification templates…</p>
        ) : filtered.length === 0 ? (
          <EmptyState title="No templates matched" message="Try clearing your search or channel filter." />
        ) : (
          <div className="admin-kv-stack">
            {filtered.map((tpl) => {
              const draft = drafts[tpl.id] || { subject: '', body: '', is_active: true };
              const isDirty =
                draft.subject !== (tpl.subject || '') ||
                draft.body !== (tpl.body || '') ||
                Boolean(draft.is_active) !== Boolean(tpl.is_active);

              return (
                <section key={tpl.id} className="admin-section">
                  <div className="admin-section__head">
                    <div>
                      <h3 className="admin-section__title">{tpl.template_key}</h3>
                      <div className="admin-cell-sub">Channel: {tpl.channel.toUpperCase()}</div>
                    </div>
                    <StatusBadge status={draft.is_active ? 'active' : 'inactive'} />
                  </div>

                  <div className="admin-form-grid">
                    <div className="admin-form-group admin-form-group--full">
                      <label htmlFor={`nt-sub-${tpl.id}`}>Subject / Title</label>
                      <input
                        id={`nt-sub-${tpl.id}`}
                        type="text"
                        className="admin-input"
                        value={draft.subject}
                        onChange={(e) =>
                          setDrafts((p) => ({
                            ...p,
                            [tpl.id]: { ...draft, subject: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="admin-form-group admin-form-group--full">
                      <label htmlFor={`nt-body-${tpl.id}`}>Message Body (supports {'{{placeholder}}'} tags)</label>
                      <textarea
                        id={`nt-body-${tpl.id}`}
                        rows={3}
                        className="admin-input"
                        value={draft.body}
                        onChange={(e) =>
                          setDrafts((p) => ({
                            ...p,
                            [tpl.id]: { ...draft, body: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="admin-note-form__row" style={{ marginTop: 12 }}>
                    <label className="admin-check">
                      <input
                        type="checkbox"
                        checked={Boolean(draft.is_active)}
                        onChange={(e) =>
                          setDrafts((p) => ({
                            ...p,
                            [tpl.id]: { ...draft, is_active: e.target.checked },
                          }))
                        }
                      />
                      Active
                    </label>
                    <button
                      type="button"
                      className={isDirty ? 'admin-btn-primary' : 'admin-btn-secondary'}
                      disabled={savingId === tpl.id || !isDirty}
                      onClick={() => handleSave(tpl)}
                    >
                      {savingId === tpl.id ? 'Saving…' : isDirty ? 'Save Template' : 'Saved'}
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
