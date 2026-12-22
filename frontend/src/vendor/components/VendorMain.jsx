import React, { useState, useEffect, useCallback } from 'react';
import '../styles/VendorMain.css';
import '../styles/VendorOpportunities.css';
import '../styles/VendorResponsive.css';
import { listOpportunities, saveOpportunity, unsaveOpportunity } from '../../api/bids.js';
import { listVendorAssignedDlp } from '../../api/dlp.js';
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

/* ---------- Small pieces ---------- */
function BidsInfo({ bidders: list = [], bids = 0 }) {
  const display = list.length ? list : [{ name: 'Z', avatar: '' }, { name: 'B', avatar: '' }];
  return (
    <div className="vm-bids">
      <span className="vm-avatars">
        {display.slice(0, 2).map((b, idx) =>
          b.avatar ? (
            <img key={`${b.name}-${idx}`} className="vm-avatar" src={b.avatar} alt={b.name} />
          ) : (
            <span key={`${b.name}-${idx}`} className="vm-avatar">{(b.name || 'V').charAt(0)}</span>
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

function mapOppCard(r) {
  return {
    id: r.id,
    requirementId: r.id,
    kind: r.type === 'om' ? 'amc' : 'jobs',
    title: r.title,
    specs: [
      r.capacityKw ? `${r.capacityKw} kW` : null,
      r.propertyType ? r.propertyType.charAt(0).toUpperCase() + r.propertyType.slice(1) : null,
      r.city || r.state,
    ]
      .filter(Boolean)
      .join(' • '),
    bids: Number(r.bidsCount || 0),
    bidders: [],
    time: r.timeLabel || 'Recent',
    duration: r.duration || (r.amcDurationMonths ? `${r.amcDurationMonths} Months` : '12 Months'),
    isSaved: Boolean(r.isSaved),
    raw: r,
  };
}

/* ---------- Component ---------- */
export default function VendorMain({ onViewAll, onOpenOpportunity, onOpenDlp }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [opportunities, setOpportunities] = useState([]);
  const [amcOpportunities, setAmcOpportunities] = useState([]);
  const [dlpRequests, setDlpRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadFeed = useCallback(async () => {
    try {
      setLoading(true);
      const [jobsRes, amcRes, dlpRes] = await Promise.all([
        listOpportunities({ type: 'new', limit: 6 }).catch(() => ({ items: [] })),
        listOpportunities({ type: 'om', limit: 6 }).catch(() => ({ items: [] })),
        listVendorAssignedDlp({ limit: 6 }).catch(() => ({ items: [] })),
      ]);
      setOpportunities((jobsRes?.items || []).map(mapOppCard));
      setAmcOpportunities((amcRes?.items || []).map(mapOppCard));
      const openDlp = (dlpRes?.items || []).filter((d) => !d.isClosed);
      setDlpRequests(openDlp);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const filters = [
    { key: 'all', label: 'All' },
    { key: 'jobs', label: 'New Jobs', count: opportunities.length },
    { key: 'amc', label: 'AMC', count: amcOpportunities.length },
    { key: 'dlp', label: 'DLP', count: dlpRequests.length },
  ];

  const show = (key) => activeFilter === 'all' || activeFilter === key;

  const toggleSave = async (item) => {
    const reqId = item.requirementId || item.id;
    try {
      if (item.isSaved) {
        await unsaveOpportunity(reqId);
      } else {
        await saveOpportunity(reqId);
      }
      await loadFeed();
    } catch {
      // ignore error
    }
  };

  const handleViewAll = (section) => {
    onViewAll?.(section);
  };
  const handleViewDocuments = (item) => {
    onOpenOpportunity?.(item, false);
  };
  const handleSubmitBid = (_section, item) => {
    onOpenOpportunity?.(item, true);
  };
  const handleViewDetails = (section, item) => {
    if (section === 'dlp') {
      onOpenDlp?.(item);
      return;
    }
    onOpenOpportunity?.(item, false);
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

      {loading && <VendorEmptyState loading title="Loading opportunities..." />}

      {/* New Opportunities */}
      {!loading && show('jobs') && (
        <section className="vm-section">
          <SectionHeader title="NEW OPPORTUNITIES" onViewAll={() => handleViewAll('jobs')} />
          {opportunities.length === 0 && (
            <VendorEmptyState
              title="No new solar opportunities right now"
              description="New customer solar installation requests matching your service area will appear here."
            />
          )}
          {opportunities.map((o) => {
            const key = `jobs-${o.id}`;
            return (
              <article key={key} className="vm-card">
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
                    className={`vm-bookmark ${o.isSaved ? 'saved' : ''}`}
                    onClick={() => toggleSave(o)}
                    aria-label="Save"
                  >
                    <BookmarkIcon filled={o.isSaved} />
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
      {!loading && show('amc') && (
        <section className="vm-section">
          <SectionHeader title="NEW AMC OPPORTUNITY" onViewAll={() => handleViewAll('amc')} />
          {amcOpportunities.length === 0 && (
            <VendorEmptyState
              title="No open AMC opportunities right now"
              description="Annual Maintenance Contract requests from customers will appear here when available."
            />
          )}
          {amcOpportunities.map((o) => {
            const key = `amc-${o.id}`;
            return (
              <article key={key} className="vm-card">
                <div className="vm-card-top">
                  <span className="vm-icon-box blue"><BatteryBoltIcon /></span>
                  <span className="vm-spacer" />
                  <button
                    type="button"
                    className={`vm-bookmark ${o.isSaved ? 'saved' : ''}`}
                    onClick={() => toggleSave(o)}
                    aria-label="Save"
                  >
                    <BookmarkIcon filled={o.isSaved} />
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
      {!loading && show('dlp') && (
        <section className="vm-section">
          <SectionHeader title="DLP REQUESTS" onViewAll={() => handleViewAll('dlp')} />
          {dlpRequests.length === 0 && (
            <VendorEmptyState
              title="No open DLP requests"
              description="Defect Liability Period service requests assigned to you will show up here."
            />
          )}
          {dlpRequests.map((d) => (
            <article key={d.id} className="vm-card">
              <div className="vm-dlp-top">
                <span className="vm-new-pill">{String(d.status || 'raised').replace(/_/g, ' ').toUpperCase()}</span>
                {d.timeLeft && (
                  <span className="vm-time-pill">
                    <span className="vm-time-icon"><ClockIcon /></span>
                    {d.timeLeft}
                  </span>
                )}
              </div>

              <div className="vm-card-info stacked">
                <h3 className="vm-card-title big">{d.projectName || d.title}</h3>
                <p className="vm-card-meta">ID: {d.projectCode} • {d.reason}</p>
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
