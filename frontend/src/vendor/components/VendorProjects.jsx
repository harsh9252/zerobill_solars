import React, { useState } from 'react';
import '../styles/VendorMain.css';
import '../styles/VendorOpportunities.css'; // vo-tabs / vo-tab reuse
import '../styles/VendorProjects.css';
import '../styles/VendorResponsive.css';
import VendorProjectDetails from './VendorProjectDetails';
import VendorAMCDetails from './VendorAMCDetails';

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

/* ---------- Data (API se aayega) ---------- */
const base = {
  title: 'Solar Array - 10 kW',
  specs: '5 kW • Residential',
  siteName: 'Rooftop Solar',
  estCompletion: '24 OCT',
  value: 270000,
  customer: { name: 'Akash Sangwan', since: 2018, avatar: '' },
};

const data = {
  jobs: [
    { id: 1, status: 'ongoing', progress: 60, ...base },
    { id: 2, status: 'completed', progress: 100, ...base },
  ],
  amc: [
    { id: 1, status: 'ongoing', progress: 60, duration: '12 Months', ...base },
    { id: 2, status: 'completed', progress: 100, duration: '12 Months', ...base },
  ],
};

const filters = [
  { key: 'ongoing', label: 'Ongoing' },
  { key: 'completed', label: 'Completed' },
];

/* ---------- Component ---------- */
export default function VendorProjects() {
  const [tab, setTab] = useState('jobs');
  const [activeFilter, setActiveFilter] = useState('ongoing');
  // selected = { project, type } -> type: 'jobs' | 'amc'
  const [selected, setSelected] = useState(null);

  // Card par click: Jobs -> project details, AMC -> AMC details
  if (selected) {
    const goBack = () => setSelected(null);
    return selected.type === 'amc' ? (
      <VendorAMCDetails project={selected.project} onBack={goBack} />
    ) : (
      <VendorProjectDetails project={selected.project} onBack={goBack} />
    );
  }

  const visible = data[tab].filter((p) => p.status === activeFilter);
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

      {/* Project cards */}
      {visible.length === 0 && <p className="vp-empty">No projects found</p>}

      {visible.map((p) => (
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
                {p.specs}{tab === 'amc' && p.duration ? ` • ${p.duration}` : ''}
              </p>
            </div>
          </div>

          <div className="vp-divider" />

          <div className="vp-progress-head">
            <span className="vp-progress-label">Overall Progress</span>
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