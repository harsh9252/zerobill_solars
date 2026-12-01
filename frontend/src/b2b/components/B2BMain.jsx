import React, { useState } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../../vendor/styles/VendorOpportunities.css';
import '../styles/B2BDashboard.css';
import '../../vendor/styles/VendorResponsive.css';
import { BookmarkIcon, ChevronRightIcon, BoxIcon, SunIcon } from './B2BIcons';
import B2BMarketCard from './B2BMarketCard';
import B2BReportModal from './B2BReportModal';
import { marketPosts } from './b2bMarketData';

/* ---------- Data (API se aayega) ---------- */
const bidders = [{ name: 'Amit', avatar: '' }, { name: 'Neha', avatar: '' }];

const filters = [
  { key: 'all', label: 'All' },
  { key: 'opps', label: 'New Opportunities', count: 4 },
  { key: 'market', label: 'Marketplace', count: 2 },
];

const opportunities = [
  {
    id: 1,
    title: 'Solar Array - 10 kW',
    specs: '5 Unit • Chandigarh',
    items: ['Inverter (10)', 'Rooftop Solar (2kWh)', 'Battery (4)', 'Cabling (1)'],
    bids: 4,
    bidders,
  },
  {
    id: 2,
    title: 'Solar Array - 10 kW',
    specs: '5 Unit • Chandigarh',
    items: ['Inverter (10)', 'Rooftop Solar (2kWh)', 'Battery (4)', 'Cabling (1)'],
    bids: 4,
    bidders,
  },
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

/* Item chips: pehle 2 dikhao, baaki "+N more" */
function ItemChips({ items }) {
  const shown = items.slice(0, 2);
  const extra = items.length - shown.length;
  return (
    <div className="b2b-chips">
      {shown.map((label, i) => (
        <span key={label} className="b2b-chip">
          <span className="b2b-chip-icon">{i === 0 ? <BoxIcon /> : <SunIcon />}</span>
          {label}
        </span>
      ))}
      {extra > 0 && <span className="b2b-chip more">+{extra} more</span>}
    </div>
  );
}

/* ---------- Component ---------- */
export default function B2BMain({ onViewAllMarketplace }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [saved, setSaved] = useState([]); // bookmark keys
  const [reporting, setReporting] = useState(null); // report popup ka post

  const show = (key) => activeFilter === 'all' || activeFilter === key;

  const toggleSave = (key) =>
    setSaved((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));

  const handleViewAll = (section) => {
    if (section === 'market' && onViewAllMarketplace) onViewAllMarketplace();
    // TODO: opps ki poori list kholein
  };
  const handleSubmitBid = (item) => {
    // TODO: bid submit flow (item.id)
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
      {show('opps') && (
        <section className="vm-section">
          <SectionHeader title="NEW OPPORTUNITIES" onViewAll={() => handleViewAll('opps')} />
          {opportunities.map((o) => {
            const key = `opps-${o.id}`;
            return (
              <article key={key} className="vm-card">
                <div className="vm-card-top">
                  <div className="vm-card-info">
                    <h3 className="vm-card-title">{o.title}</h3>
                    <p className="vm-card-meta">{o.specs}</p>
                  </div>
                  <button
                    type="button"
                    className={`vm-bookmark big ${saved.includes(key) ? 'saved' : ''}`}
                    onClick={() => toggleSave(key)}
                    aria-label="Save"
                  >
                    <BookmarkIcon filled={saved.includes(key)} />
                  </button>
                </div>

                <ItemChips items={o.items} />
                <BidsInfo bidders={o.bidders} bids={o.bids} />

                <div className="vm-actions">
                  <button type="button" className="vm-btn solid" onClick={() => handleSubmitBid(o)}>
                    Submit Bid
                  </button>
                  <button type="button" className="vm-btn outline" onClick={() => handleViewDetails('opps', o)}>
                    View Details
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Explore the Marketplace */}
      {show('market') && (
        <section className="vm-section">
          <SectionHeader title="EXPLORE THE MARKETPLACE" onViewAll={() => handleViewAll('market')} />
          {marketPosts.slice(0, 2).map((m) => (
            <B2BMarketCard
              key={`market-${m.id}`}
              post={m}
              onOpen={(post) => handleViewDetails('market', post)}
              onReport={setReporting}
            />
          ))}
        </section>
      )}

      {reporting && <B2BReportModal post={reporting} onClose={() => setReporting(null)} />}
    </>
  );
}
