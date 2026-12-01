import React, { useState, useRef, useEffect } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import B2BPageHead from './B2BPageHead';
import { VerifiedIcon, ArrowDownIcon, StarIcon, ChatIcon, ShieldCheckIcon, ClockIcon, CardIcon } from './B2BIcons';
import { receivedBids, sortOptions } from './b2bOpportunityData';

const perkIcons = { shield: ShieldCheckIcon, clock: ClockIcon, card: CardIcon };

const sorters = {
  newest: (a, b) => b.order - a.order,
  recommended: (a, b) => a.rank - b.rank,
  lowest: (a, b) => a.amountNum - b.amountNum,
  rated: (a, b) => b.rating - a.rating,
  fastest: (a, b) => a.weeks - b.weeks,
};

/* Bids Received: request par aayi saari vendor bids */
export default function B2BBidsReceived({ request, onBack, onViewBid, onAsk, onChat, onFinalize }) {
  const [sort, setSort] = useState('newest');
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) setSortOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  // TODO: bids API se aayengi (request.id)
  const bids = [...receivedBids].sort(sorters[sort]);
  const sortLabel = sortOptions.find((o) => o.key === sort).label;

  return (
    <section className="b2b-page">
      <B2BPageHead
        title={`Bids Received • ${bids.length}`}
        subtitle={`${request.category} • ID: ${request.refId}`}
        onBack={onBack}
      />

      <div className="b2b-body">
        <div className="b2b-toolbar">
          <span className="b2b-verified">
            <span className="b2b-verified-icon"><VerifiedIcon /></span>
            All bids ZBE-verified
          </span>

          <div className="b2b-sort-wrap" ref={sortRef}>
            <button type="button" className="b2b-sort" onClick={() => setSortOpen((o) => !o)}>
              Sort: {sortLabel}
              <span className="b2b-sort-icon"><ArrowDownIcon /></span>
            </button>
            {sortOpen && (
              <div className="b2b-sort-menu" role="menu">
                <p className="b2b-sort-title">Sort By</p>
                {sortOptions.map((o) => (
                  <button
                    key={o.key}
                    type="button"
                    role="menuitemradio"
                    aria-checked={sort === o.key}
                    className="b2b-sort-option"
                    onClick={() => {
                      setSort(o.key);
                      setSortOpen(false);
                    }}
                  >
                    {o.label}
                    <span className={`b2b-radio ${sort === o.key ? 'on' : ''}`} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {bids.map((b) => (
          <article key={b.id} className="vm-card">
            <div className="b2b-row">
              <span className="b2b-avatar-sq">{b.initials}</span>
              <div className="b2b-row-text">
                <button type="button" className="b2b-poster-title" onClick={() => onViewBid(b)}>
                  {b.vendor}
                </button>
                <small className="b2b-rating">
                  <span className="b2b-star"><StarIcon /></span>
                  {b.rating} ({b.reviews}) • {b.exp} yrs exp
                </small>
              </div>
              <button type="button" className="b2b-chat-btn" aria-label="Chat" onClick={() => onChat(b)}>
                <ChatIcon />
              </button>
            </div>

            <div className="b2b-price-row">
              <p className="b2b-amount">{b.amount}</p>
              {b.subsidy && <span className="b2b-subsidy">{b.subsidy}</span>}
            </div>

            <div className="vm-divider" />

            {b.chips && (
              <div className="b2b-pchips">
                {b.chips.map((c) => <span key={c} className="b2b-pchip">{c}</span>)}
                {b.moreChips > 0 && <span className="b2b-pchip more">+ {b.moreChips} More</span>}
              </div>
            )}

            {b.specs && (
              <div className="b2b-pchips">
                {b.specs.map(([k, v]) => (
                  <span key={k} className="b2b-pchip">{k}: <b>{v}</b></span>
                ))}
              </div>
            )}

            {b.perks && (
              <div className="b2b-perks">
                {b.perks.map((p) => {
                  const Icon = perkIcons[p.icon];
                  return (
                    <span key={p.text} className="b2b-perk">
                      <span className="b2b-perk-icon"><Icon /></span>
                      {p.text}
                    </span>
                  );
                })}
              </div>
            )}

            <div className="vm-actions">
              <button
                type="button"
                className="vm-btn outline"
                onClick={() => (b.secondary === 'ask' ? onAsk(b) : onViewBid(b))}
              >
                {b.secondary === 'ask' ? 'Ask a question' : 'View Details'}
              </button>
              <button type="button" className="vm-btn solid" onClick={() => onFinalize(b)}>
                Finalize Vendor
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
