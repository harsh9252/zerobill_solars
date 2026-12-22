import React, { useState } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../../vendor/styles/VendorOpportunities.css';
import '../styles/B2BDashboard.css';
import { BookmarkIcon, ClockIcon } from './B2BIcons';
import { BidsInfo, ItemChips } from './B2BParts';
import VendorEmptyState from '../../vendor/components/VendorEmptyState';

const statusMeta = {
  new: { label: 'NEW REQUEST', cls: 'new' },
  pending: { label: 'PENDING BID', cls: 'pending' },
  won: { label: 'BID WON', cls: 'won' },
  lost: { label: 'BID LOST', cls: 'lost' },
};

const filters = [
  { key: 'all', label: 'All', statuses: null },
  { key: 'new', label: 'New', statuses: ['new'] },
  { key: 'pending', label: 'Pending', statuses: ['pending'] },
  { key: 'won', label: 'Won', statuses: ['won'] },
  { key: 'lost', label: 'Lost', statuses: ['lost'] },
];

/* NEW OPPORTUNITIES tab: filters + status wale cards */
export default function B2BOpportunityList({
  items = [],
  loading = false,
  onToggleSave,
  onSubmitBid,
  onViewDetails,
  onViewProject,
}) {
  const [activeFilter, setActiveFilter] = useState('all');

  const current = filters.find((f) => f.key === activeFilter);
  const visible = current.statuses ? items.filter((o) => current.statuses.includes(o.status)) : items;
  const countOf = (f) => (f.statuses ? items.filter((o) => f.statuses.includes(o.status)).length : null);

  const renderButtons = (o) => {
    if (o.status === 'new') {
      return (
        <div className="vm-actions">
          <button type="button" className="vm-btn solid" onClick={() => onSubmitBid(o)}>Submit Bid</button>
          <button type="button" className="vm-btn outline" onClick={() => onViewDetails(o)}>View Details</button>
        </div>
      );
    }
    if (o.status === 'won') {
      return (
        <button type="button" className="vm-btn solid wide" onClick={() => onViewProject(o)}>View Project</button>
      );
    }
    return (
      <button type="button" className="vm-btn solid wide" onClick={() => onViewDetails(o)}>View Details</button>
    );
  };

  return (
    <>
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

      {loading && <VendorEmptyState loading title="Loading opportunities..." />}
      {!loading && visible.length === 0 && (
        <VendorEmptyState
          title="No opportunities found"
          description="No B2B opportunities match this filter right now. Check back soon or try another filter."
        />
      )}

      {visible.map((o) => {
        const key = `opp-${o.id}`;
        const meta = statusMeta[o.status] || statusMeta.new;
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
              <div className="vm-card-info">
                <h3 className="vm-card-title">{o.title}</h3>
                <p className="vm-card-meta">{o.specs}</p>
              </div>
              <button
                type="button"
                className={`vm-bookmark big ${o.isSaved ? 'saved' : ''}`}
                onClick={() => onToggleSave && onToggleSave(o)}
                aria-label="Save"
              >
                <BookmarkIcon filled={Boolean(o.isSaved)} />
              </button>
            </div>

            {o.status === 'new' && (
              <>
                <ItemChips items={o.items} />
                <BidsInfo bidders={o.bidders} bids={o.bids} />
              </>
            )}

            {o.status === 'pending' && (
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

            <div className="vm-divider" />
            {renderButtons(o)}
          </article>
        );
      })}
    </>
  );
}
