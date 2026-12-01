import React, { useState } from 'react';
import '../styles/VendorMain.css';
import '../styles/VendorOpportunities.css';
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

const DocIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7 3h7l4 4v14H7V3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M10 12h5M10 16h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const CalendarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="5" width="16" height="15" rx="2" stroke="currentColor" strokeWidth="1.8" />
    <path d="M4 10h16M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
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

const filters = [
  { key: 'all', label: 'All' },
  { key: 'jobs', label: 'New Jobs', count: 4 },
  { key: 'amc', label: 'AMC', count: 4 },
  { key: 'dlp', label: 'DLP', count: 4 },
];

const opportunities = [
  { id: 1, title: 'Solar Array - 10 kW', specs: '5 kW • Residential • Chandigarh', bids: 4, bidders, time: 'Today' },
  { id: 2, title: 'Solar Array - 10 kW', specs: '5 kW • Residential • Chandigarh', bids: 4, bidders, time: '2 Days Ago' },
];

const amcOpportunities = [
  { id: 1, title: 'Solar Array - 10 kW', specs: '5 kW • Residential • Chandigarh', bids: 4, bidders, duration: '12 Months' },
];

const dlpRequests = [
  { id: 1, title: 'Solar Array - 10 kW', refId: 'ZBE-99201', issue: 'Inverter Charging Issue', timeLeft: '12:32 Hr Left' },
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

function SectionHeader({ title, onViewAll }) {
  return (
    <div className="vm-section-head">
      <h2 className="vm-section-title">{title}</h2>
      <button type="button" className="vm-view-all" onClick={onViewAll}>
        View all <span className="vm-view-all-icon"><ChevronRightIcon /></span>
      </button>
    </div>
  );
}

/* ---------- Component ---------- */
export default function VendorMain() {
  const [activeFilter, setActiveFilter] = useState('all');
  const [saved, setSaved] = useState([]); // bookmark keys

  const show = (key) => activeFilter === 'all' || activeFilter === key;

  const toggleSave = (key) =>
    setSaved((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));

  const handleViewAll = (section) => {
    // TODO: section (jobs / amc / dlp) ki poori list kholein
  };
  const handleViewDocuments = (item) => {
    // TODO: opportunity ke documents kholein
  };
  const handleSubmitBid = (section, item) => {
    // TODO: bid submit flow (section, item.id)
  };
  const handleViewDetails = (section, item) => {
    // TODO: details page kholein (section, item.id)
  };

  return (
    <>
      {/* Filters */}
      <div className="vm-filters">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`vm-filter ${activeFilter === f.key ? 'active' : ''}`}
            onClick={() => setActiveFilter(f.key)}
          >
            {f.label}{f.count !== undefined && ` (${f.count})`}
          </button>
        ))}
      </div>

      {/* New Opportunities */}
      {show('jobs') && (
        <section className="vm-section">
          <SectionHeader title="NEW OPPORTUNITIES" onViewAll={() => handleViewAll('jobs')} />
          {opportunities.map((o) => {
            const key = `jobs-${o.id}`;
            return (
              <article key={key} className="vm-card">
                {/* NEW REQUEST badge + time */}
                <div className="vo-top">
                  <span className="vo-status new">NEW REQUEST</span>
                  <span className="vo-time">
                    <span className="vo-time-icon"><ClockIcon /></span>
                    {o.time}
                  </span>
                </div>

                <div className="vm-card-top">
                  <span className="vm-icon-box green"><SunIcon /></span>
                  <div className="vm-card-info">
                    <h3 className="vm-card-title">{o.title}</h3>
                    <p className="vm-card-meta">{o.specs}</p>
                  </div>
                  <button
                    type="button"
                    className={`vm-bookmark ${saved.includes(key) ? 'saved' : ''}`}
                    onClick={() => toggleSave(key)}
                    aria-label="Save"
                  >
                    <BookmarkIcon filled={saved.includes(key)} />
                  </button>
                </div>

                <div className="vm-card-row">
                  <BidsInfo bidders={o.bidders} bids={o.bids} />
                  <button type="button" className="vm-chip-btn" onClick={() => handleViewDocuments(o)}>
                    <span className="vm-chip-icon green"><DocIcon /></span>
                    View Documents
                  </button>
                </div>

                <div className="vm-actions">
                  <button type="button" className="vm-btn solid" onClick={() => handleSubmitBid('jobs', o)}>
                    Submit Bid
                  </button>
                  <button type="button" className="vm-btn outline" onClick={() => handleViewDetails('jobs', o)}>
                    View Details
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* New AMC Opportunity */}
      {show('amc') && (
        <section className="vm-section">
          <SectionHeader title="NEW AMC OPPORTUNITY" onViewAll={() => handleViewAll('amc')} />
          {amcOpportunities.map((o) => {
            const key = `amc-${o.id}`;
            return (
              <article key={key} className="vm-card">
                <div className="vm-card-top">
                  <span className="vm-icon-box blue"><BatteryBoltIcon /></span>
                  <span className="vm-spacer" />
                  <button
                    type="button"
                    className={`vm-bookmark ${saved.includes(key) ? 'saved' : ''}`}
                    onClick={() => toggleSave(key)}
                    aria-label="Save"
                  >
                    <BookmarkIcon filled={saved.includes(key)} />
                  </button>
                </div>

                <div className="vm-card-info stacked">
                  <h3 className="vm-card-title">{o.title}</h3>
                  <p className="vm-card-meta">{o.specs}</p>
                </div>

                <div className="vm-card-row">
                  <BidsInfo bidders={o.bidders} bids={o.bids} />
                  <span className="vm-chip-btn static">
                    <span className="vm-chip-icon"><CalendarIcon /></span>
                    {o.duration}
                  </span>
                </div>

                <div className="vm-actions">
                  <button type="button" className="vm-btn solid" onClick={() => handleSubmitBid('amc', o)}>
                    Submit Bid
                  </button>
                  <button type="button" className="vm-btn outline" onClick={() => handleViewDetails('amc', o)}>
                    View Details
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* DLP Requests */}
      {show('dlp') && (
        <section className="vm-section">
          <SectionHeader title="DLP REQUESTS" onViewAll={() => handleViewAll('dlp')} />
          {dlpRequests.map((d) => (
            <article key={d.id} className="vm-card">
              <div className="vm-dlp-top">
                <span className="vm-new-pill">NEW REQUEST</span>
                <span className="vm-time-pill">
                  <span className="vm-time-icon"><ClockIcon /></span>
                  {d.timeLeft}
                </span>
              </div>

              <div className="vm-card-info stacked">
                <h3 className="vm-card-title big">{d.title}</h3>
                <p className="vm-card-meta">ID: {d.refId} • {d.issue}</p>
              </div>

              <div className="vm-divider" />

              <button type="button" className="vm-btn solid wide" onClick={() => handleViewDetails('dlp', d)}>
                View Details
                <span className="vm-btn-arrow"><ChevronRightIcon /></span>
              </button>
            </article>
          ))}
        </section>
      )}
    </>
  );
}