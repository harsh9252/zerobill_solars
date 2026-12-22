import React, { useState, useEffect, useCallback } from 'react';
import '../styles/VendorMain.css';
import '../styles/VendorOpportunities.css'; // vo-tabs / vo-tab reuse
import '../styles/VendorProjects.css';
import '../styles/VendorResponsive.css';
import VendorProjectDetails from './VendorProjectDetails';
import VendorAMCDetails from './VendorAMCDetails';
import { listVendorProjects } from '../../api/projects.js';
import { listAssignedAmc } from '../../api/amc.js';
import VendorEmptyState from './VendorEmptyState';

/* ---------- Icons ---------- */
const SunIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="2" />
    <line x1="12" y1="1" x2="12" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <line x1="12" y1="21" x2="12" y2="23" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <line x1="1" y1="12" x2="3" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <line x1="21" y1="12" x2="23" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const BatteryBoltIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="7" width="16" height="10" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
    <path d="M21.5 10.5v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M11.5 9l-2 3h3l-2 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const filters = [
  { key: 'ongoing', label: 'Ongoing' },
  { key: 'completed', label: 'Completed' },
];

const formatPropLabel = (p) => (p ? p.charAt(0).toUpperCase() + p.slice(1) : '');

function mapApiProjectToCard(p) {
  const est = p.expectedCompletionAt
    ? new Date(p.expectedCompletionAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase()
    : 'TBD';
  return {
    id: p.id,
    projectCode: p.projectCode,
    code: p.projectCode,
    type: p.type,
    status: p.status === 'completed' ? 'completed' : p.status === 'cancelled' ? 'cancelled' : 'ongoing',
    rawStatus: p.status,
    progress: Number(p.progressPct || 0),
    title: p.title,
    specs: [
      p.capacityKw ? `${p.capacityKw} kW` : null,
      formatPropLabel(p.propertyType),
      p.city,
      p.projectCode,
    ]
      .filter(Boolean)
      .join(' • '),
    siteName: p.systemType ? p.systemType.replace(/_/g, ' ') : 'Rooftop Solar',
    estCompletion: est,
    value: Number(p.totalAmount || 0),
    kwp: p.capacityKw ? `${p.capacityKw}kWp` : '',
    meta: [
      p.capacityKw ? `${p.capacityKw} kW` : null,
      formatPropLabel(p.propertyType),
      p.projectCode,
    ]
      .filter(Boolean)
      .join(' • '),
    customer: {
      name: p.customer?.fullName || 'Customer',
      since: 2024,
      avatar: '',
    },
    raw: p,
  };
}

function mapAmcSubscriptionToCard(sub) {
  const total = Number(sub.totalVisits || 0);
  const consumed = Number(sub.consumedVisits || 0);
  const progress = total > 0 ? Math.min(100, Math.round((consumed / total) * 100)) : 0;
  const isCompleted = sub.status === 'expired' || (total > 0 && consumed >= total);

  return {
    id: sub.id,
    subscriptionId: sub.id,
    code: sub.contractCode,
    contractCode: sub.contractCode,
    type: 'om',
    status: isCompleted ? 'completed' : 'ongoing',
    rawStatus: sub.status,
    progress,
    title: sub.siteName || `AMC Contract ${sub.contractCode}`,
    siteName: sub.siteName || `AMC Contract ${sub.contractCode}`,
    specs: [
      sub.capacityKw ? `${sub.capacityKw} kW` : null,
      formatPropLabel(sub.propertyType),
      sub.city,
      sub.contractCode,
    ]
      .filter(Boolean)
      .join(' • '),
    kwp: sub.capacityKw ? `${sub.capacityKw}kWp` : '',
    meta: [
      sub.capacityKw ? `${sub.capacityKw} kW` : null,
      formatPropLabel(sub.propertyType),
      `${sub.durationMonths || 12} Months`,
    ]
      .filter(Boolean)
      .join(' • '),
    customer: sub.customer || { name: 'Customer', since: 2024, avatar: '' },
    subscription: sub,
  };
}

/* ---------- Component ---------- */
export default function VendorProjects({ onOpenChat, onNeedHelp }) {
  const [tab, setTab] = useState('jobs');
  const [activeFilter, setActiveFilter] = useState('ongoing');
  const [projects, setProjects] = useState([]);
  const [amcContracts, setAmcContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // selected = { project, type } -> type: 'jobs' | 'amc'
  const [selected, setSelected] = useState(null);

  const loadProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [projRes, amcRes] = await Promise.all([
        listVendorProjects({ limit: 100 }),
        listAssignedAmc({ limit: 100 }).catch(() => ({ items: [] })),
      ]);
      setProjects((projRes?.items || []).map(mapApiProjectToCard));
      setAmcContracts((amcRes?.items || []).map(mapAmcSubscriptionToCard));
    } catch (err) {
      setError(err.message || 'Failed to load vendor projects');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // Card click: Jobs -> project details, AMC -> AMC details
  if (selected) {
    const goBack = () => {
      setSelected(null);
      loadProjects();
    };
    return selected.type === 'amc' ? (
      <VendorAMCDetails
        project={selected.project}
        onBack={goBack}
        onOpenChat={onOpenChat}
        onNeedHelp={onNeedHelp}
      />
    ) : (
      <VendorProjectDetails project={selected.project} onBack={goBack} onOpenChat={onOpenChat} />
    );
  }

  const byTab = tab === 'amc'
    ? amcContracts
    : projects.filter((p) => p.type !== 'om');
  const visible = byTab.filter((p) => p.status === activeFilter);
  const Icon = tab === 'amc' ? BatteryBoltIcon : SunIcon;

  const switchTab = (t) => {
    setTab(t);
    setActiveFilter('ongoing');
  };

  const handleOpenProject = (project) => setSelected({ project, type: tab });

  return (
    <>
      {/* Tabs */}
      <div className="vo-tabs">
        <button type="button" className={`vo-tab ${tab === 'jobs' ? 'active' : ''}`} onClick={() => switchTab('jobs')}>
          NEW JOBS
        </button>
        <button type="button" className={`vo-tab ${tab === 'amc' ? 'active' : ''}`} onClick={() => switchTab('amc')}>
          AMC
        </button>
      </div>

      {/* Filters */}
      <div className="vm-filters">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`vm-filter ${activeFilter === f.key ? 'active' : ''}`}
            onClick={() => setActiveFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <p className="vp-empty" style={{ color: '#dc2626' }}>{error}</p>}
      {loading && <VendorEmptyState loading title="Loading projects..." />}
      {!loading && !error && visible.length === 0 && (
        <VendorEmptyState
          title={
            tab === 'amc'
              ? (activeFilter === 'completed' ? 'No completed AMC contracts yet' : 'No AMC contracts assigned yet')
              : (activeFilter === 'completed' ? 'No completed projects yet' : 'No ongoing projects found')
          }
          description={
            tab === 'amc'
              ? 'Your assigned Annual Maintenance Contracts will appear here once awarded.'
              : 'Once a customer accepts your bid, your active solar project will appear here.'
          }
        />
      )}

      {!loading &&
        visible.map((p) => (
          <article
            key={`${tab}-${p.id}`}
            className="vp-card"
            role="button"
            tabIndex={0}
            onClick={() => handleOpenProject(p)}
            onKeyDown={(e) => e.key === 'Enter' && handleOpenProject(p)}
          >
            <div className="vp-top">
              <span className={`vm-icon-box ${tab === 'amc' ? 'blue' : 'green'}`}><Icon /></span>
              <div className="vm-card-info">
                <h3 className="vp-title">{p.title}</h3>
                <p className="vp-meta">
                  {p.specs}
                  {p.raw?.isDelayed ? ' • Delayed' : ''}
                </p>
              </div>
            </div>

            <div className="vp-divider" />

            <div className="vp-progress-head">
              <span className="vp-progress-label">{tab === 'amc' ? 'Visits Progress' : 'Overall Progress'}</span>
              <span className="vp-progress-value">{p.progress}% Completed</span>
            </div>

            <div className="vp-bar">
              <div className="vp-bar-fill" style={{ width: `${p.progress}%` }} />
            </div>
          </article>
        ))}
    </>
  );
}
