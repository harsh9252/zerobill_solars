import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../components/AdminLayout.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Toast from '../components/Toast.jsx';
import CustomDropdown from '../../components/CustomDropdown.jsx';
import {
  getAdminAmcSubscriptions,
  getAdminAmcPlans,
  createAdminAmcPlan,
  updateAdminAmcPlan,
  assignAdminAmcVendor,
  getAdminAmcReports,
  downloadAdminAmcReport,
  getVendors,
  getSetting,
  updateSetting,
} from '../../api/admin.js';
import '../styles/AdminPage.css';

const TABS = [
  { key: 'subscriptions', label: 'AMC Contracts & Renewals' },
  { key: 'plans', label: 'Fixed Plans & Mode' },
  { key: 'reports', label: 'Service Reports' },
];

const fmt = (n) => `₹${Math.round(Number(n || 0)).toLocaleString('en-IN')}`;

export default function AmcPage() {
  const [tab, setTab] = useState('subscriptions');
  const [toast, setToast] = useState({ message: '', type: 'success' });

  // Subscriptions tab state
  const [subs, setSubs] = useState([]);
  const [subFilter, setSubFilter] = useState('all'); // all | unassigned | expiringSoon | active | expired
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [subPage, setSubPage] = useState(1);
  const [subPagination, setSubPagination] = useState({ page: 1, limit: 15, total: 0 });
  const [subLoading, setSubLoading] = useState(true);

  // Assign vendor modal
  const [vendors, setVendors] = useState([]);
  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [assignBusy, setAssignBusy] = useState(false);

  // Plans tab state
  const [plans, setPlans] = useState([]);
  const [amcMode, setAmcMode] = useState('bidding');
  const [planDrafts, setPlanDrafts] = useState({});
  const [newPlan, setNewPlan] = useState({ code: '', name: '', visitsPerYear: '4', ratePerKwpYear: '0', coverage: 'Panel Cleaning' });
  const [planBusy, setPlanBusy] = useState(false);

  // Reports tab state
  const [reports, setReports] = useState([]);
  const [repPage, setRepPage] = useState(1);
  const [repPagination, setRepPagination] = useState({ page: 1, limit: 15, total: 0 });
  const [repLoading, setRepLoading] = useState(false);

  const loadSubscriptions = useCallback(async () => {
    try {
      setSubLoading(true);
      const params = { page: subPage, limit: 15, search };
      if (subFilter === 'unassigned') params.unassigned = true;
      else if (subFilter === 'expiringSoon') params.expiringSoon = true;
      else if (subFilter !== 'all') params.status = subFilter;

      const res = await getAdminAmcSubscriptions(params);
      setSubs(res?.items || []);
      setSubPagination(res?.pagination || { page: 1, limit: 15, total: 0 });
    } catch (err) {
      setToast({ message: err.message || 'Failed to load AMC subscriptions', type: 'error' });
    } finally {
      setSubLoading(false);
    }
  }, [subFilter, search, subPage]);

  const loadPlansAndMode = useCallback(async () => {
    try {
      const [plansRes, modeSetting] = await Promise.all([
        getAdminAmcPlans(),
        getSetting('amc_mode').catch(() => null),
      ]);
      const list = plansRes?.items || [];
      setPlans(list);
      const drafts = {};
      list.forEach((p) => {
        drafts[p.id] = {
          name: p.name,
          visitsPerYear: String(p.visitsPerYear),
          ratePerKwpYear: String(p.ratePerKwpYear),
          coverage: (p.coverage || []).join(', '),
          isActive: Boolean(p.isActive),
        };
      });
      setPlanDrafts(drafts);
      if (modeSetting?.setting_value) {
        setAmcMode(String(modeSetting.setting_value));
      }
    } catch (err) {
      setToast({ message: err.message || 'Failed to load AMC plans', type: 'error' });
    }
  }, []);

  const loadReports = useCallback(async () => {
    try {
      setRepLoading(true);
      const res = await getAdminAmcReports({ page: repPage, limit: 15 });
      setReports(res?.items || []);
      setRepPagination(res?.pagination || { page: 1, limit: 15, total: 0 });
    } catch (err) {
      setToast({ message: err.message || 'Failed to load service reports', type: 'error' });
    } finally {
      setRepLoading(false);
    }
  }, [repPage]);

  useEffect(() => {
    if (tab === 'subscriptions') loadSubscriptions();
    if (tab === 'plans') loadPlansAndMode();
    if (tab === 'reports') loadReports();
  }, [tab, loadSubscriptions, loadPlansAndMode, loadReports]);

  useEffect(() => {
    getVendors({ kyc_status: 'approved', limit: 100 })
      .then((res) => setVendors(res?.items || []))
      .catch(() => {});
  }, []);

  const handleAssignVendor = async () => {
    if (!assignTarget || !selectedVendorId || assignBusy) return;
    try {
      setAssignBusy(true);
      await assignAdminAmcVendor(assignTarget.id, {
        vendorId: Number(selectedVendorId),
        note: assignNote.trim() || undefined,
      });
      setToast({ message: `Vendor assigned to ${assignTarget.contractCode}`, type: 'success' });
      setAssignTarget(null);
      setSelectedVendorId('');
      setAssignNote('');
      await loadSubscriptions();
    } catch (err) {
      setToast({ message: err.message || 'Assignment failed', type: 'error' });
    } finally {
      setAssignBusy(false);
    }
  };

  const handleSaveMode = async (nextMode) => {
    try {
      await updateSetting('amc_mode', nextMode);
      setAmcMode(nextMode);
      setToast({ message: `AMC mode updated to "${nextMode}"`, type: 'success' });
    } catch (err) {
      setToast({ message: err.message || 'Failed to update AMC mode', type: 'error' });
    }
  };

  const handleSavePlan = async (planId) => {
    const d = planDrafts[planId];
    if (!d || planBusy) return;
    try {
      setPlanBusy(true);
      await updateAdminAmcPlan(planId, {
        name: d.name,
        visitsPerYear: Number(d.visitsPerYear),
        ratePerKwpYear: Number(d.ratePerKwpYear),
        coverage: d.coverage.split(',').map((s) => s.trim()).filter(Boolean),
        isActive: d.isActive,
      });
      setToast({ message: 'AMC plan updated', type: 'success' });
      await loadPlansAndMode();
    } catch (err) {
      setToast({ message: err.message || 'Failed to update plan', type: 'error' });
    } finally {
      setPlanBusy(false);
    }
  };

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    if (!newPlan.code.trim() || !newPlan.name.trim() || planBusy) return;
    try {
      setPlanBusy(true);
      await createAdminAmcPlan({
        code: newPlan.code.trim(),
        name: newPlan.name.trim(),
        visitsPerYear: Number(newPlan.visitsPerYear || 4),
        ratePerKwpYear: Number(newPlan.ratePerKwpYear || 0),
        coverage: newPlan.coverage.split(',').map((s) => s.trim()).filter(Boolean),
        isActive: true,
      });
      setNewPlan({ code: '', name: '', visitsPerYear: '4', ratePerKwpYear: '0', coverage: 'Panel Cleaning' });
      setToast({ message: 'AMC plan created', type: 'success' });
      await loadPlansAndMode();
    } catch (err) {
      setToast({ message: err.message || 'Failed to create plan', type: 'error' });
    } finally {
      setPlanBusy(false);
    }
  };

  const subColumns = [
    {
      key: 'contractCode',
      label: 'Contract',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">{val} · {row.siteName}</div>
          <div className="admin-cell-sub">{row.planName} · {row.capacityKw ? `${row.capacityKw} kW` : ''}</div>
        </div>
      ),
    },
    {
      key: 'customer',
      label: 'Customer',
      render: (c) => (
        <div>
          <div className="admin-cell-title">{c?.name || 'Customer'}</div>
          <div className="admin-cell-sub">{c?.phone || '—'}</div>
        </div>
      ),
    },
    {
      key: 'vendorName',
      label: 'Assigned Vendor',
      render: (val) => val || <span style={{ color: 'var(--ap-danger)', fontWeight: 600 }}>Unassigned</span>,
    },
    {
      key: 'consumedVisits',
      label: 'Visits',
      render: (val, row) => `${val}/${row.totalVisits}`,
    },
    {
      key: 'totalCost',
      label: 'Value',
      render: (val) => fmt(val),
    },
    {
      key: 'validity',
      label: 'Validity',
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'actions',
      label: 'Action',
      render: (_v, row) => (
        <button
          type="button"
          className="admin-btn-secondary"
          onClick={() => {
            setAssignTarget(row);
            setSelectedVendorId(row.vendorId ? String(row.vendorId) : '');
            setAssignNote('');
          }}
        >
          {row.vendorId ? 'Reassign' : 'Assign Vendor'}
        </button>
      ),
    },
  ];

  const reportColumns = [
    {
      key: 'contractCode',
      label: 'Contract & Visit',
      render: (val, row) => (
        <div>
          <div className="admin-cell-title">{val} · Visit #{row.visitNo}</div>
          <div className="admin-cell-sub">{row.siteName}</div>
        </div>
      ),
    },
    { key: 'customerName', label: 'Customer' },
    { key: 'vendorName', label: 'Vendor' },
    { key: 'summary', label: 'Summary' },
    {
      key: 'completedOn',
      label: 'Completed On',
      render: (val) => (val ? new Date(val).toLocaleDateString('en-GB') : '—'),
    },
    {
      key: 'actions',
      label: 'PDF',
      render: (_v, row) => (
        <button
          type="button"
          className="admin-btn-secondary"
          onClick={() => downloadAdminAmcReport(row.visitId, row.originalName)}
        >
          Download
        </button>
      ),
    },
  ];

  return (
    <AdminLayout title="AMC & O&M Management">
      <div className="admin-page">
        <div className="admin-page-header">
          <div>
            <h2>AMC / O&amp;M Management</h2>
            <p className="admin-muted">
              Manage bid-based AMC contracts, vendor assignments, expiring renewals, fixed plans, and visit reports.
            </p>
          </div>
        </div>

        <div className="admin-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`admin-tab${tab === t.key ? ' is-active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'subscriptions' && (
          <>
            <div className="admin-chips" style={{ marginTop: '8px' }}>
              {[
                { key: 'all', label: 'All' },
                { key: 'unassigned', label: 'Needs Vendor Assignment' },
                { key: 'expiringSoon', label: 'Expiring Soon (Renewals)' },
                { key: 'active', label: 'Active' },
                { key: 'expired', label: 'Expired' },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`admin-chip${subFilter === f.key ? ' is-active' : ''}`}
                  onClick={() => { setSubFilter(f.key); setSubPage(1); }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubPage(1);
                setSearch(searchInput.trim());
              }}
              className="admin-filters"
            >
              <input
                type="text"
                className="admin-input admin-input--grow"
                placeholder="Search AMC code, site name, customer, vendor..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <button type="submit" className="admin-btn-primary">Search</button>
            </form>

            <DataTable
              columns={subColumns}
              data={subs}
              loading={subLoading}
              search={false}
              emptyMessage="No AMC subscriptions found."
              pagination={subPagination}
              onPageChange={(next) => setSubPage(next)}
            />
          </>
        )}

        {tab === 'plans' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <section className="admin-section">
              <h3 className="admin-section__title">AMC Mode Configuration</h3>
              <p className="admin-muted" style={{ marginBottom: '12px' }}>
                Controls whether customers post AMC requirements for vendor bidding, buy fixed plans, or both.
              </p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {['bidding', 'plans', 'both'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={amcMode === m ? 'admin-btn-primary' : 'admin-btn-secondary'}
                    onClick={() => handleSaveMode(m)}
                  >
                    {m.toUpperCase()}
                  </button>
                ))}
              </div>
            </section>

            <section className="admin-section">
              <h3 className="admin-section__title">Fixed AMC Plans (Basic / Standard / Premium)</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {plans.map((p) => {
                  const d = planDrafts[p.id] || {};
                  return (
                    <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '1fr 110px 140px 2fr auto auto', gap: '8px', alignItems: 'center' }}>
                      <input
                        className="admin-input"
                        value={d.name || ''}
                        onChange={(e) => setPlanDrafts((prev) => ({ ...prev, [p.id]: { ...prev[p.id], name: e.target.value } }))}
                        placeholder="Plan Name"
                      />
                      <input
                        type="number"
                        className="admin-input"
                        value={d.visitsPerYear || ''}
                        onChange={(e) => setPlanDrafts((prev) => ({ ...prev, [p.id]: { ...prev[p.id], visitsPerYear: e.target.value } }))}
                        placeholder="Visits/Yr"
                      />
                      <input
                        type="number"
                        className="admin-input"
                        value={d.ratePerKwpYear || ''}
                        onChange={(e) => setPlanDrafts((prev) => ({ ...prev, [p.id]: { ...prev[p.id], ratePerKwpYear: e.target.value } }))}
                        placeholder="Rs/kWp/yr"
                      />
                      <input
                        className="admin-input"
                        value={d.coverage || ''}
                        onChange={(e) => setPlanDrafts((prev) => ({ ...prev, [p.id]: { ...prev[p.id], coverage: e.target.value } }))}
                        placeholder="Coverage comma separated"
                      />
                      <label style={{ display: 'flex', gap: '6px', alignItems: 'center', fontSize: '13px' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(d.isActive)}
                          onChange={(e) => setPlanDrafts((prev) => ({ ...prev, [p.id]: { ...prev[p.id], isActive: e.target.checked } }))}
                        />
                        Active
                      </label>
                      <button type="button" className="admin-btn-primary" disabled={planBusy} onClick={() => handleSavePlan(p.id)}>
                        Save
                      </button>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleCreatePlan} style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #e5e7eb', display: 'grid', gridTemplateColumns: '120px 1fr 100px 120px 2fr auto', gap: '8px' }}>
                <input
                  className="admin-input"
                  placeholder="Code (e.g. gold)"
                  value={newPlan.code}
                  onChange={(e) => setNewPlan((prev) => ({ ...prev, code: e.target.value }))}
                />
                <input
                  className="admin-input"
                  placeholder="New Plan Name"
                  value={newPlan.name}
                  onChange={(e) => setNewPlan((prev) => ({ ...prev, name: e.target.value }))}
                />
                <input
                  type="number"
                  className="admin-input"
                  placeholder="Visits"
                  value={newPlan.visitsPerYear}
                  onChange={(e) => setNewPlan((prev) => ({ ...prev, visitsPerYear: e.target.value }))}
                />
                <input
                  type="number"
                  className="admin-input"
                  placeholder="Rs/kWp/yr"
                  value={newPlan.ratePerKwpYear}
                  onChange={(e) => setNewPlan((prev) => ({ ...prev, ratePerKwpYear: e.target.value }))}
                />
                <input
                  className="admin-input"
                  placeholder="Coverage"
                  value={newPlan.coverage}
                  onChange={(e) => setNewPlan((prev) => ({ ...prev, coverage: e.target.value }))}
                />
                <button type="submit" className="admin-btn-secondary" disabled={planBusy}>Add Plan</button>
              </form>
            </section>
          </div>
        )}

        {tab === 'reports' && (
          <DataTable
            columns={reportColumns}
            data={reports}
            loading={repLoading}
            search={false}
            emptyMessage="No service reports uploaded yet."
            pagination={repPagination}
            onPageChange={(next) => setRepPage(next)}
          />
        )}

        {assignTarget && (
          <div className="admin-modal-overlay" onClick={() => setAssignTarget(null)} role="presentation">
            <div
              className="admin-modal admin-modal--wide"
              style={{ maxWidth: '500px', overflow: 'visible' }}
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="admin-modal__head">
                <strong>Assign Vendor · {assignTarget.contractCode}</strong>
                <button
                  type="button"
                  className="admin-icon-btn"
                  aria-label="Close modal"
                  onClick={() => setAssignTarget(null)}
                >
                  ✕
                </button>
              </div>
              <div className="admin-modal__body admin-modal__body--left" style={{ overflow: 'visible' }}>
                <div className="admin-form-group">
                  <CustomDropdown
                    label="Approved Vendor"
                    placeholder="Select vendor"
                    value={selectedVendorId}
                    onChange={(v) => setSelectedVendorId(v?.value || v)}
                    options={vendors.map((v) => ({
                      value: String(v.id),
                      label: `${v.companyName || v.company_name}${v.city ? ` (${v.city})` : ''}`,
                    }))}
                  />
                </div>
                <div className="admin-form-group">
                  <label htmlFor="amc-assign-note">Assignment Note (optional)</label>
                  <input
                    id="amc-assign-note"
                    type="text"
                    className="admin-input"
                    placeholder="Add assignment instructions or note..."
                    value={assignNote}
                    onChange={(e) => setAssignNote(e.target.value)}
                  />
                </div>
                <div className="admin-modal__actions">
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    disabled={assignBusy}
                    onClick={() => setAssignTarget(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="admin-btn-primary"
                    disabled={assignBusy || !selectedVendorId}
                    onClick={handleAssignVendor}
                  >
                    {assignBusy ? 'Assigning...' : 'Confirm Assignment'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: 'success' })} />
      </div>
    </AdminLayout>
  );
}
