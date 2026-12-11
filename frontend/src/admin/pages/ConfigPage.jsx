import React, { useState, useEffect, useCallback, useMemo } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import Toast from '../components/Toast.jsx';
import EmptyState from '../components/EmptyState.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';

const BOOLEAN_OPTIONS = [
  { value: 'true', label: 'Enabled (true)' },
  { value: 'false', label: 'Disabled (false)' },
];
import { getSettings, updateSetting } from '../../api/admin.js';
import '../styles/AdminPage.css';

const titleCase = (value) =>
  String(value || 'general')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export default function ConfigPage() {
  const [settings, setSettings] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [groupFilter, setGroupFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [savingKey, setSavingKey] = useState(null);
  const [toast, setToast] = useState({ message: '', type: 'success' });

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getSettings();
      const list = Array.isArray(data) ? data : [];
      setSettings(list);

      const initialDrafts = {};
      list.forEach((s) => {
        initialDrafts[s.setting_key] =
          s.value_type === 'json' && typeof s.setting_value === 'object'
            ? JSON.stringify(s.setting_value)
            : s.setting_value ?? '';
      });
      setDrafts(initialDrafts);
    } catch (err) {
      setError(err.message || 'Failed to load platform settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const groups = useMemo(() => {
    const set = new Set();
    settings.forEach((s) => set.add(s.group_name || 'general'));
    return [...set];
  }, [settings]);

  const groupedSettings = useMemo(() => {
    const q = search.trim().toLowerCase();
    const visible = settings.filter((s) => {
      if (groupFilter && (s.group_name || 'general') !== groupFilter) return false;
      if (!q) return true;
      return (
        s.setting_key.toLowerCase().includes(q) ||
        String(s.description || '').toLowerCase().includes(q)
      );
    });

    const map = new Map();
    visible.forEach((s) => {
      const grp = s.group_name || 'general';
      if (!map.has(grp)) map.set(grp, []);
      map.get(grp).push(s);
    });
    return [...map.entries()];
  }, [settings, groupFilter, search]);

  const handleSave = async (setting) => {
    const rawValue = drafts[setting.setting_key];
    let payloadValue = rawValue;

    if (setting.value_type === 'number') {
      const num = Number(rawValue);
      if (Number.isNaN(num)) {
        setToast({ message: `Enter a valid number for ${setting.setting_key}.`, type: 'error' });
        return;
      }
      payloadValue = num;
    } else if (setting.value_type === 'boolean') {
      payloadValue = rawValue === true || rawValue === 'true' || rawValue === '1' ? 'true' : 'false';
    } else {
      payloadValue = String(rawValue ?? '');
    }

    try {
      setSavingKey(setting.setting_key);
      await updateSetting(setting.setting_key, payloadValue);
      setSettings((prev) =>
        prev.map((item) =>
          item.setting_key === setting.setting_key
            ? { ...item, setting_value: payloadValue }
            : item
        )
      );
      setToast({ message: `Updated "${titleCase(setting.setting_key)}".`, type: 'success' });
    } catch (err) {
      setToast({ message: err.message || 'Failed to update setting', type: 'error' });
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <AdminLayout title="Platform Configuration">
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-title">
            <h2>Platform Configuration</h2>
            {!loading && !error && (
              <span className="admin-section__meta">
                <strong>{settings.length}</strong> settings
              </span>
            )}
          </div>
          <button
            type="button"
            className="admin-btn-secondary"
            onClick={fetchSettings}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {groups.length > 1 && (
          <div className="admin-chips" role="group" aria-label="Filter by setting group">
            <button
              type="button"
              className={`admin-chip${groupFilter === '' ? ' is-active' : ''}`}
              aria-pressed={groupFilter === ''}
              onClick={() => setGroupFilter('')}
            >
              All groups
            </button>
            {groups.map((grp) => (
              <button
                key={grp}
                type="button"
                className={`admin-chip${groupFilter === grp ? ' is-active' : ''}`}
                aria-pressed={groupFilter === grp}
                onClick={() => setGroupFilter(grp)}
              >
                {titleCase(grp)}
              </button>
            ))}
          </div>
        )}

        <div className="admin-filters">
          <input
            type="search"
            className="admin-input admin-input--grow"
            placeholder="Search setting key or description..."
            aria-label="Search settings"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {(search || groupFilter) && (
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={() => {
                setSearch('');
                setGroupFilter('');
              }}
            >
              Clear
            </button>
          )}
        </div>

        {error && (
          <div className="admin-error" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p className="admin-loading">Loading platform configuration…</p>
        ) : groupedSettings.length === 0 ? (
          <EmptyState
            title="No matching settings"
            message="No platform settings matched your search or group filter."
          />
        ) : (
          <div className="admin-kv-stack">
            {groupedSettings.map(([groupName, items]) => (
              <section key={groupName} className="admin-section">
                <div className="admin-section__head">
                  <h3 className="admin-section__title">{titleCase(groupName)}</h3>
                  <span className="admin-section__meta">
                    <strong>{items.length}</strong> {items.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                <div className="admin-config-list">
                  {items.map((item) => {
                    const draft = drafts[item.setting_key];
                    const isBool = item.value_type === 'boolean';
                    const isSaving = savingKey === item.setting_key;
                    const originalComparable =
                      item.value_type === 'json' && typeof item.setting_value === 'object'
                        ? JSON.stringify(item.setting_value)
                        : String(item.setting_value ?? '');
                    const isDirty = String(draft ?? '') !== originalComparable;

                    return (
                      <div key={item.setting_key} className="admin-config-row">
                        <div className="admin-config-row__meta">
                          <div className="admin-config-row__key">
                            {titleCase(item.setting_key)}
                            {item.is_public ? (
                              <span
                                className="admin-pill admin-pill--info"
                                style={{ marginLeft: 8 }}
                              >
                                Public
                              </span>
                            ) : null}
                          </div>
                          {item.description && (
                            <div className="admin-config-row__desc">{item.description}</div>
                          )}
                        </div>

                        <div className="admin-config-row__control">
                          {isBool ? (
                            <CustomDropdown
                              value={
                                draft === true || draft === 'true' || draft === '1'
                                  ? 'true'
                                  : 'false'
                              }
                              onChange={(val) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [item.setting_key]: val,
                                }))
                              }
                              options={BOOLEAN_OPTIONS}
                            />
                          ) : (
                            <input
                              type={item.value_type === 'number' ? 'number' : 'text'}
                              step="any"
                              className="admin-input"
                              aria-label={item.setting_key}
                              value={draft ?? ''}
                              onChange={(e) =>
                                setDrafts((prev) => ({
                                  ...prev,
                                  [item.setting_key]: e.target.value,
                                }))
                              }
                            />
                          )}
                        </div>

                        <div className="admin-config-row__action">
                          <button
                            type="button"
                            className={isDirty ? 'admin-btn-primary' : 'admin-btn-secondary'}
                            disabled={isSaving || !isDirty}
                            onClick={() => handleSave(item)}
                          >
                            {isSaving ? 'Saving…' : isDirty ? 'Save' : 'Saved'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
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
