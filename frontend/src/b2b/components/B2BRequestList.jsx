import React, { useState } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import { BidsInfo, ItemChips } from './B2BParts';
import VendorEmptyState from '../../vendor/components/VendorEmptyState';

const filters = [
  { key: 'awaiting', label: 'Awaiting Bids' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

/* MY REQUESTS tab: meri post ki hui requirements */
export default function B2BRequestList({ items = [], loading = false, onViewDetails }) {
  const [activeFilter, setActiveFilter] = useState('awaiting');

  const visible = items.filter((r) => r.status === activeFilter);
  const countOf = (key) => items.filter((r) => r.status === key).length;

  return (
    <>
      <div className="vm-filters">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`vm-filter ${activeFilter === f.key ? 'active' : ''}`}
            onClick={() => setActiveFilter(f.key)}
          >
            {f.label} ({countOf(f.key)})
          </button>
        ))}
      </div>

      {loading && <VendorEmptyState loading title="Loading requests..." />}
      {!loading && visible.length === 0 && (
        <VendorEmptyState
          title="No requests found"
          description={
            activeFilter === 'awaiting'
              ? 'Your posted B2B requirements awaiting bids will appear here.'
              : activeFilter === 'completed'
                ? 'Your completed B2B requests will appear here.'
                : 'Any cancelled B2B requests will be listed here.'
          }
        />
      )}

      {visible.map((r) => {
        const isCompleted = r.status === 'completed';
        return (
          <article
            key={r.id}
            className={`vm-card ${isCompleted ? 'b2b-clickable' : ''}`}
            onClick={isCompleted ? () => onViewDetails(r) : undefined}
          >
            <div className="vm-card-info">
              <h3 className="vm-card-title">{r.title}</h3>
              <p className="vm-card-meta">{r.specs} • {r.time}</p>
            </div>

            {(r.status === 'awaiting' || isCompleted) && <ItemChips items={r.items} />}

            {r.status === 'awaiting' && (
              <div className="vm-card-row">
                <BidsInfo bidders={r.bidders} bids={r.bids} suffix=" received" />
                {r.price && r.price !== '—' && r.price !== '-' && (
                  <span className="b2b-row-price">{r.price}</span>
                )}
              </div>
            )}

            {isCompleted && (
              <>
                <div className="vm-divider" />
                <div className="b2b-progress-wrap">
                  <div className="b2b-progress-row">
                    <div className="b2b-progress-date">
                      <small>Completed on</small>
                      <b>{r.completedOn}</b>
                    </div>
                    <span className="b2b-progress-pct">100% Completed</span>
                  </div>
                  <div className="b2b-progress"><span style={{ width: '100%' }} /></div>
                </div>
              </>
            )}

            {!isCompleted && (
              <>
                <div className="vm-divider" />
                <button type="button" className="vm-btn solid wide" onClick={() => onViewDetails(r)}>
                  View Details
                </button>
              </>
            )}
          </article>
        );
      })}
    </>
  );
}
