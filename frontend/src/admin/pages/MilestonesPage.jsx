import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import Toast from '../components/Toast.jsx';
import EmptyState from '../components/EmptyState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { getMilestoneTemplates, updateMilestoneTemplate } from '../../api/admin.js';
import '../styles/AdminPage.css';

export default function MilestonesPage() {
  const [templates, setTemplates] = useState([]);
  const [draftItems, setDraftItems] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchTemplates = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getMilestoneTemplates();
      const list = Array.isArray(data) ? data : [];
      setTemplates(list);
      const initial = {};
      list.forEach((tpl) => {
        initial[tpl.id] = (tpl.items || []).map((item) => ({
          seq: item.seq,
          title: item.title || '',
          description: item.description || '',
          percent: Number(item.percent || 0),
          is_final: Boolean(item.is_final),
        }));
      });
      setDraftItems(initial);
    } catch (err) {
      setError(err.message || 'Failed to load milestone templates');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const updateItemField = (tplId, idx, field, value) => {
    setDraftItems((prev) => ({
      ...prev,
      [tplId]: (prev[tplId] || []).map((it, i) => (i === idx ? { ...it, [field]: value } : it)),
    }));
  };

  const addItem = (tplId) => {
    setDraftItems((prev) => {
      const current = prev[tplId] || [];
      return {
        ...prev,
        [tplId]: [
          ...current,
          { seq: current.length + 1, title: '', description: '', percent: 0, is_final: false },
        ],
      };
    });
  };

  const removeItem = (tplId, idx) => {
    setDraftItems((prev) => {
      const next = (prev[tplId] || []).filter((_, i) => i !== idx).map((it, i) => ({ ...it, seq: i + 1 }));
      return { ...prev, [tplId]: next };
    });
  };

  const handleSave = async (tpl) => {
    const items = (draftItems[tpl.id] || []).map((it, idx) => ({
      seq: idx + 1,
      title: String(it.title || '').trim(),
      description: String(it.description || '').trim(),
      percent: Number(it.percent || 0),
      is_final: Boolean(it.is_final),
    }));

    if (items.some((it) => !it.title)) {
      setToast({ message: 'Every milestone stage must have a title.', type: 'error' });
      return;
    }

    const total = items.reduce((sum, it) => sum + it.percent, 0);
    if (total !== 100) {
      setToast({ message: `Milestone percentages must total 100% (currently ${total}%).`, type: 'error' });
      return;
    }

    try {
      setSavingId(tpl.id);
      await updateMilestoneTemplate(tpl.id, { items });
      setToast({ message: `Updated "${tpl.name}" milestone template.`, type: 'success' });
      await fetchTemplates();
    } catch (err) {
      setToast({ message: err.message || 'Failed to update milestone template', type: 'error' });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <AdminLayout title="Milestones">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Milestone Templates</h2>
            {!loading && !error && (
              <span className="admin-section__meta">
                <strong>{templates.length}</strong> templates
              </span>
            )}
          </div>
          <button type="button" className="admin-btn-secondary" onClick={fetchTemplates} disabled={loading}>
            Refresh
          </button>
        </div>

        {error && <div className="admin-error" role="alert">{error}</div>}

        {loading ? (
          <p className="admin-loading">Loading milestone templates…</p>
        ) : templates.length === 0 ? (
          <EmptyState title="No milestone templates" message="No milestone templates found in the database." />
        ) : (
          <div className="admin-kv-stack">
            {templates.map((tpl) => {
              const items = draftItems[tpl.id] || [];
              const totalPct = items.reduce((s, it) => s + Number(it.percent || 0), 0);
              const rangeLabel = tpl.is_vendor_defined
                ? 'Vendor-defined payment terms'
                : tpl.min_kw !== null || tpl.max_kw !== null
                  ? `${tpl.min_kw ?? 0} – ${tpl.max_kw ?? '∞'} kWp`
                  : 'All capacities';

              return (
                <section key={tpl.id} className="admin-section">
                  <div className="admin-section__head">
                    <div>
                      <h3 className="admin-section__title">{tpl.name}</h3>
                      <div className="admin-cell-sub">
                        Property: <strong className="admin-cap">{tpl.property_type}</strong> • {rangeLabel}
                      </div>
                    </div>
                    <div className="admin-header-actions">
                      <StatusBadge status={tpl.is_active ? 'active' : 'inactive'} />
                      {!tpl.is_vendor_defined && (
                        <span className={`admin-pill ${totalPct === 100 ? 'admin-pill--info' : ''}`}>
                          Total: {totalPct}%
                        </span>
                      )}
                    </div>
                  </div>

                  {tpl.is_vendor_defined ? (
                    <p className="admin-config-row__desc" style={{ margin: 0 }}>
                      Industrial projects use milestone schedules proposed by the winning vendor in their bid.
                    </p>
                  ) : (
                    <>
                      <div className="admin-table-wrap">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>#</th>
                              <th>Stage Title</th>
                              <th>Description</th>
                              <th style={{ width: 110 }}>Percent (%)</th>
                              <th style={{ width: 110 }}>Final OTP</th>
                              <th style={{ width: 90 }}>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {items.map((item, idx) => (
                              <tr key={`${tpl.id}-${idx}`}>
                                <td>{idx + 1}</td>
                                <td>
                                  <input
                                    type="text"
                                    className="admin-input"
                                    value={item.title}
                                    onChange={(e) => updateItemField(tpl.id, idx, 'title', e.target.value)}
                                  />
                                </td>
                                <td>
                                  <input
                                    type="text"
                                    className="admin-input"
                                    value={item.description}
                                    onChange={(e) => updateItemField(tpl.id, idx, 'description', e.target.value)}
                                  />
                                </td>
                                <td>
                                  <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="1"
                                    className="admin-input"
                                    value={item.percent}
                                    onChange={(e) => updateItemField(tpl.id, idx, 'percent', Number(e.target.value))}
                                  />
                                </td>
                                <td>
                                  <label className="admin-check">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(item.is_final)}
                                      onChange={(e) => updateItemField(tpl.id, idx, 'is_final', e.target.checked)}
                                    />
                                    Final
                                  </label>
                                </td>
                                <td>
                                  <button
                                    type="button"
                                    className="admin-btn-danger-outline admin-btn-sm"
                                    disabled={items.length <= 1}
                                    onClick={() => removeItem(tpl.id, idx)}
                                  >
                                    Remove
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="admin-note-form__row" style={{ marginTop: 14 }}>
                        <button
                          type="button"
                          className="admin-btn-secondary"
                          onClick={() => addItem(tpl.id)}
                        >
                          + Add Stage
                        </button>
                        <button
                          type="button"
                          className="admin-btn-primary"
                          disabled={savingId === tpl.id}
                          onClick={() => handleSave(tpl)}
                        >
                          {savingId === tpl.id ? 'Saving…' : 'Save Template'}
                        </button>
                      </div>
                    </>
                  )}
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
