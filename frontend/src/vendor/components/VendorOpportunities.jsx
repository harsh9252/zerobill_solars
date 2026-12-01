import React, { useState } from 'react';
import '../styles/VendorMain.css';
import '../styles/VendorOpportunities.css';
import VendorReviewOpportunity from './VendorReviewOpportunity';
import '../styles/VendorResponsive.css';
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

const BookmarkIcon = ({ filled }) => (
  <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} xmlns="http://www.w3.org/2000/svg">
    <path d="M6 4h12v17l-6-4-6 4V4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

const ClockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
    <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ---------- Data (API se aayega) ---------- */
const bidders = [{ name: 'Amit', avatar: '' }, { name: 'Neha', avatar: '' }];

const base = { title: 'Solar Array - 10 kW', specs: '5 kW • Residential • Chandigarh', bidders, bids: 4 };
const amcBase = { ...base, specs: `${base.specs} • 12 Months`, duration: '12 Months' };
const data = {
  jobs: [
    { id: 1, status: 'new', time: 'Today', ...base },
    { id: 2, status: 'new', time: '2 Days Ago', ...base },
    { id: 3, status: 'pending', time: '2 Days Ago', yourBid: '4.5 Lakh', ...base },
    { id: 4, status: 'approved', time: '2 Days Ago', yourBid: '4.5 Lakh', ...base },
    { id: 5, status: 'won', time: '4 Days Ago', amount: '4.5 Lakh', ...base },
    { id: 6, status: 'lost', time: '7 Days Ago', yourBid: '4.5 Lakh', ...base },
  ],
   amc: [
    { id: 1, status: 'new', time: '7 Days Ago', ...amcBase },
    { id: 2, status: 'new', time: '7 Days Ago', ...amcBase },
    { id: 3, status: 'pending', time: '2 Days Ago', yourBid: '4.5 Lakh', ...amcBase },
    { id: 4, status: 'approved', time: '2 Days Ago', yourBid: '4.5 Lakh', ...amcBase },
    { id: 5, status: 'won', time: '4 Days Ago', amount: '4.5 Lakh', ...amcBase },
    { id: 6, status: 'lost', time: '7 Days Ago', yourBid: '4.5 Lakh', ...amcBase },
  ],
};

const statusMeta = {
  new: { label: 'NEW REQUEST', cls: 'new' },
  pending: { label: 'PENDING BID', cls: 'pending' },
  approved: { label: 'APPROVED', cls: 'approved' },
  won: { label: 'BID WON', cls: 'won' },
  lost: { label: 'BID LOST', cls: 'lost' },
};

/* statuses: us filter tab mein kaun se status dikhenge */
const filters = [
  { key: 'all', label: 'All', statuses: null },
  { key: 'new', label: 'New Jobs', statuses: ['new'] },
  { key: 'pending', label: 'Pending', statuses: ['pending', 'approved'] },
  { key: 'won', label: 'Won', statuses: ['won'] },
  { key: 'lost', label: 'Lost', statuses: ['lost'] },
];

/* ---------- Small pieces ---------- */
function BidsInfo({ bidders: list, bids }) {
  return (
    <div className="vm-bids">
      <span className="vm-avatars">
        {list.slice(0, 2).map((b) =>
          b.avatar ? (
            <img key={b.name} className="vm-avatar" src={b.avatar} alt={b.name} />
          ) : (
            <span key={b.name} className="vm-avatar">{b.name.charAt(0)}</span>
          )
        )}
      </span>
      <span className="vm-bids-pill">+{bids} bids</span>
    </div>
  );
}

function WideButton({ label, onClick }) {
  return (
    <button type="button" className="vm-btn solid wide" onClick={onClick}>
      {label}
      <span className="vm-btn-arrow"><ChevronRightIcon /></span>
    </button>
  );
}

/* ---------- Component ---------- */
export default function VendorOpportunities({ onGoDashboard }) {
  const [tab, setTab] = useState('jobs');
  const [activeFilter, setActiveFilter] = useState('all');
  const [saved, setSaved] = useState([]);
  const [selected, setSelected] = useState(null); // review page ka item
  const [startWithBid, setStartWithBid] = useState(false);

  const list = data[tab];
  const current = filters.find((f) => f.key === activeFilter);
  const visible = current.statuses ? list.filter((o) => current.statuses.includes(o.status)) : list;
  const countOf = (f) => (f.statuses ? list.filter((o) => f.statuses.includes(o.status)).length : null);
  const Icon = tab === 'amc' ? BatteryBoltIcon : SunIcon;

  const toggleSave = (key) =>
    setSaved((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]));

  const switchTab = (t) => {
    setTab(t);
    setActiveFilter('all');
  };

const handleSubmitBid = (item) => { setStartWithBid(true); setSelected({ ...item, kind: tab }); };
const handleViewDetails = (item) => { setStartWithBid(false); setSelected({ ...item, kind: tab }); };
  const handleViewProject = (item) => { /* TODO: project page */ };

  const renderButtons = (o) => {
    if (o.status === 'won') {
      return <WideButton label="View Project" onClick={() => handleViewProject(o)} />;
    }
    if (o.status === 'new') {
      return (
        <div className="vm-actions">
          <button type="button" className="vm-btn solid" onClick={() => handleSubmitBid(o)}>
            Submit Bid
          </button>
          <button type="button" className="vm-btn outline" onClick={() => handleViewDetails(o)}>
            View Details
          </button>
        </div>
      );
    }
    // pending, approved, lost: sirf View Details (All tab mein bhi)
    return <WideButton label="View Details" onClick={() => handleViewDetails(o)} />;
  };

  /* Review page (View Details / Submit Bid dabane par) */
  if (selected) {
    return (
      <VendorReviewOpportunity
        item={selected}
        startWithBid={startWithBid}
        onBack={() => setSelected(null)}
        onGoDashboard={() => {
          setSelected(null);
          if (onGoDashboard) onGoDashboard();
        }}
      />
    );
  }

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
        {filters.map((f) => {
          const count = countOf(f);
          return (
            <button
              key={f.key}
              type="button"
              className={`vm-filter ${activeFilter === f.key ? 'active' : ''}`}
              onClick={() => setActiveFilter(f.key)}
            >
              {f.label}{count !== null && ` (${count})`}
            </button>
          );
        })}
      </div>

      {/* Cards */}
      {visible.map((o) => {
        const key = `${tab}-${o.id}`;
        const meta = statusMeta[o.status];
        return (
          <article key={key} className="vm-card">
            <div className="vo-top">
              <span className={`vo-status ${meta.cls}`}>{meta.label}</span>
              <span className="vo-time">
                <span className="vo-time-icon"><ClockIcon /></span>
                {o.time}
              </span>
            </div>

            <div className="vm-card-top">
              <span className={`vm-icon-box ${tab === 'amc' ? 'blue' : 'green'}`}><Icon /></span>
              <div className="vm-card-info">
                <h3 className="vm-card-title">{o.title}</h3>
                <p className="vm-card-meta">{o.specs}</p>
              </div>
              {o.status === 'new' && (
                <button
                  type="button"
                  className={`vm-bookmark ${saved.includes(key) ? 'saved' : ''}`}
                  onClick={() => toggleSave(key)}
                  aria-label="Save"
                >
                  <BookmarkIcon filled={saved.includes(key)} />
                </button>
              )}
            </div>

            {o.status === 'new' && <BidsInfo bidders={o.bidders} bids={o.bids} />}

            {(o.status === 'pending' || o.status === 'approved') && (
              <div className="vm-card-row">
                <BidsInfo bidders={o.bidders} bids={o.bids} />
                <span className="vo-bid-line">Your Bid: <b>{o.yourBid}</b></span>
              </div>
            )}

            {o.status === 'won' && (
              <span className="vo-bid-line">Winning Bid: <b className="green">{o.amount}</b></span>
            )}

            {o.status === 'lost' && (
              <span className="vo-bid-line">Your Bid: <b>{o.yourBid}</b></span>
            )}

            {renderButtons(o)}
          </article>
        );
      })}
    </>
  );
}