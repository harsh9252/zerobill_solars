import React, { useState, useEffect, useCallback } from 'react';
import '../styles/VendorMain.css';
import '../styles/VendorOpportunities.css';
import VendorReviewOpportunity from './VendorReviewOpportunity';
import '../styles/VendorResponsive.css';
import CustomDropdown from '../../components/CustomDropdown';
import VendorEmptyState from './VendorEmptyState';
import {
  listOpportunities,
  listMyBids,
  saveOpportunity,
  unsaveOpportunity,
} from '../../api/bids.js';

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

/* ---------- Helpers ---------- */
function formatInrShort(amount) {
  const n = Number(amount || 0);
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n >= 100000) {
    return `₹${(n / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  }
  return `₹${n.toLocaleString('en-IN')}`;
}

function formatDeadlineCountdown(deadline) {
  if (!deadline) return '';
  const diff = new Date(deadline).getTime() - Date.now();
  if (diff <= 0) return 'Deadline passed';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return `${days}d ${hours}h left`;
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${mins}m left`;
}

function mapBidStatusToUi(bidStatus) {
  if (bidStatus === 'pending_verification') return 'pending';
  if (bidStatus === 'verified' || bidStatus === 'shortlisted') return 'approved';
  if (bidStatus === 'rejected') return 'rejected';
  if (bidStatus === 'won') return 'won';
  if (bidStatus === 'lost') return 'lost';
  return 'pending';
}

const statusMeta = {
  new: { label: 'NEW REQUEST', cls: 'new' },
  pending: { label: 'APPROVAL PENDING', cls: 'pending' },
  approved: { label: 'LIVE / VERIFIED', cls: 'approved' },
  rejected: { label: 'REJECTED', cls: 'lost' },
  won: { label: 'BID WON', cls: 'won' },
  lost: { label: 'BID LOST', cls: 'lost' },
};

const filters = [
  { key: 'all', label: 'All', statuses: null },
  { key: 'new', label: 'New Jobs', statuses: ['new'] },
  { key: 'pending', label: 'Pending', statuses: ['pending', 'approved'] },
  { key: 'rejected', label: 'Rejected', statuses: ['rejected'] },
  { key: 'won', label: 'Won', statuses: ['won'] },
  { key: 'lost', label: 'Lost', statuses: ['lost'] },
];

/* ---------- Small pieces ---------- */
function BidsInfo({ bids }) {
  return (
    <div className="vm-bids">
      <span className="vm-avatars">
        <span className="vm-avatar">Z</span>
        <span className="vm-avatar">B</span>
      </span>
      <span className="vm-bids-pill">{bids} {bids === 1 ? 'bid' : 'bids'}</span>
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
export default function VendorOpportunities({ onGoDashboard, initialSelected = null, onClearInitialSelected }) {
  const [tab, setTab] = useState(initialSelected?.kind === 'amc' ? 'amc' : 'jobs');
  const [activeFilter, setActiveFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('');
  const [propertyFilter, setPropertyFilter] = useState('');
  const [capacityFilter, setCapacityFilter] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(initialSelected);
  const [startWithBid, setStartWithBid] = useState(Boolean(initialSelected?.startWithBid));

  useEffect(() => {
    if (initialSelected) {
      setTab(initialSelected.kind === 'amc' ? 'amc' : 'jobs');
      setSelected(initialSelected);
      setStartWithBid(Boolean(initialSelected.startWithBid));
      if (onClearInitialSelected) onClearInitialSelected();
    }
  }, [initialSelected, onClearInitialSelected]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const reqType = tab === 'amc' ? 'om' : 'new';

      const oppParams = { type: reqType, limit: 100 };
      if (cityFilter.trim()) oppParams.city = cityFilter.trim();
      if (propertyFilter) oppParams.propertyType = propertyFilter;
      if (capacityFilter === '0-10') {
        oppParams.minKw = 0;
        oppParams.maxKw = 10;
      } else if (capacityFilter === '10-50') {
        oppParams.minKw = 10;
        oppParams.maxKw = 50;
      } else if (capacityFilter === '50+') {
        oppParams.minKw = 50;
      }
      if (savedOnly) oppParams.savedOnly = true;

      const [oppRes, bidsRes] = await Promise.all([
        listOpportunities(oppParams),
        listMyBids({ type: reqType, limit: 100 }),
      ]);

      const myBidsList = bidsRes?.items || [];
      const bidByReqId = new Map();
      for (const b of myBidsList) {
        bidByReqId.set(b.requirementId, b);
      }

      const merged = [];
      const seenReqIds = new Set();

      // 1. Open eligible opportunities without a bid -> 'new'
      for (const o of oppRes?.items || []) {
        seenReqIds.add(o.id);
        const existingBid = bidByReqId.get(o.id);
        const propLabel = o.propertyType ? o.propertyType.charAt(0).toUpperCase() + o.propertyType.slice(1) : '';
        const capLabel = o.capacityKw ? `${o.capacityKw} kW` : null;
        const locLabel = o.city || o.state || o.locationText;
        const specs = [capLabel, propLabel, locLabel, o.duration].filter(Boolean).join(' • ');

        if (!existingBid) {
          merged.push({
            id: o.id,
            requirementId: o.id,
            bidId: null,
            requirementCode: o.requirementCode,
            status: 'new',
            time: o.timeLabel || 'Today',
            countdown: formatDeadlineCountdown(o.biddingDeadline),
            isDeadlinePassed: o.isDeadlinePassed,
            biddingDeadline: o.biddingDeadline,
            title: o.title,
            specs,
            city: o.city,
            propertyType: o.propertyType,
            capacityKw: o.capacityKw,
            duration: o.duration,
            bids: o.bidsCount || 0,
            isSaved: Boolean(o.isSaved),
            kind: tab,
          });
        }
      }

      // 2. Vendor's submitted bids (pending, approved, rejected, won, lost)
      for (const b of myBidsList) {
        const req = b.requirement || {};
        if (cityFilter.trim() && !String(req.city || '').toLowerCase().includes(cityFilter.trim().toLowerCase())) {
          continue;
        }
        if (propertyFilter && req.propertyType !== propertyFilter) {
          continue;
        }
        if (savedOnly) continue;

        const propLabel = req.propertyType ? req.propertyType.charAt(0).toUpperCase() + req.propertyType.slice(1) : '';
        const capLabel = req.capacityKw ? `${req.capacityKw} kW` : null;
        const locLabel = req.city || req.state || req.locationText;
        const specs = [capLabel, propLabel, locLabel, req.duration].filter(Boolean).join(' • ');
        const uiStatus = mapBidStatusToUi(b.status);
        const priceDisplay = tab === 'amc' && b.monthlyPrice
          ? `${formatInrShort(b.monthlyPrice)}/mo`
          : formatInrShort(b.totalPrice);

        merged.push({
          id: `bid-${b.id}`,
          requirementId: b.requirementId,
          bidId: b.id,
          requirementCode: req.requirementCode,
          status: uiStatus,
          rawBidStatus: b.status,
          rejectReason: b.rejectReason,
          time: formatRelativeLabelFallback(b.submittedAt),
          countdown: formatDeadlineCountdown(req.biddingDeadline),
          isDeadlinePassed: Boolean(req.isDeadlinePassed),
          biddingDeadline: req.biddingDeadline,
          title: req.title || `Requirement #${b.requirementId}`,
          specs,
          city: req.city,
          propertyType: req.propertyType,
          capacityKw: req.capacityKw,
          duration: req.duration,
          bids: b.totalBidsOnRequirement || 1,
          yourBid: priceDisplay,
          amount: priceDisplay,
          isSaved: false,
          kind: tab,
        });
      }

      setItems(merged);
    } catch (err) {
      setError(err.message || 'Failed to load opportunities');
    } finally {
      setLoading(false);
    }
  }, [tab, cityFilter, propertyFilter, capacityFilter, savedOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const current = filters.find((f) => f.key === activeFilter) || filters[0];
  const visible = current.statuses ? items.filter((o) => current.statuses.includes(o.status)) : items;
  const countOf = (f) => (f.statuses ? items.filter((o) => f.statuses.includes(o.status)).length : null);
  const Icon = tab === 'amc' ? BatteryBoltIcon : SunIcon;

  const toggleSave = async (item) => {
    try {
      if (item.isSaved) {
        await unsaveOpportunity(item.requirementId);
      } else {
        await saveOpportunity(item.requirementId);
      }
      setItems((prev) =>
        prev.map((x) => (x.requirementId === item.requirementId ? { ...x, isSaved: !x.isSaved } : x))
      );
    } catch (err) {
      console.error('Save opportunity failed:', err);
    }
  };

  const switchTab = (t) => {
    setTab(t);
    setActiveFilter('all');
  };

  const handleSubmitBid = (item) => {
    setStartWithBid(true);
    setSelected({ ...item, kind: tab });
  };

  const handleViewDetails = (item) => {
    setStartWithBid(false);
    setSelected({ ...item, kind: tab });
  };

  const handleViewProject = () => {
    if (onGoDashboard) onGoDashboard();
  };

  const renderButtons = (o) => {
    if (o.status === 'won') {
      return <WideButton label="View Project" onClick={() => handleViewProject(o)} />;
    }
    if (o.status === 'new') {
      return (
        <div className="vm-actions">
          <button
            type="button"
            className="vm-btn solid"
            disabled={o.isDeadlinePassed}
            style={o.isDeadlinePassed ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
            onClick={() => handleSubmitBid(o)}
          >
            {o.isDeadlinePassed ? 'Deadline Passed' : 'Submit Bid'}
          </button>
          <button type="button" className="vm-btn outline" onClick={() => handleViewDetails(o)}>
            View Details
          </button>
        </div>
      );
    }
    return <WideButton label="View Details" onClick={() => handleViewDetails(o)} />;
  };

  if (selected) {
    return (
      <VendorReviewOpportunity
        item={selected}
        startWithBid={startWithBid}
        onBack={() => {
          setSelected(null);
          loadData();
        }}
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

      {/* Status Filters */}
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

      {/* Attribute Filters (City / Type / Capacity / Saved) */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '4px' }}>
        <input
          type="text"
          placeholder="Filter by city..."
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          style={{
            flex: '1 1 120px',
            height: '38px',
            boxSizing: 'border-box',
            padding: '0 12px',
            borderRadius: '8px',
            border: '1px solid #E5E7EB',
            fontSize: '13px',
            fontFamily: 'Manrope, sans-serif',
            background: '#fff',
          }}
        />
        <div style={{ minWidth: '130px' }}>
          <CustomDropdown
            options={[
              { label: 'All Types', value: '' },
              { label: 'Residential', value: 'residential' },
              { label: 'Commercial', value: 'commercial' },
              { label: 'Industrial', value: 'industrial' },
            ]}
            placeholder="All Types"
            value={propertyFilter}
            onChange={setPropertyFilter}
            variant="light"
          />
        </div>
        <div style={{ minWidth: '140px' }}>
          <CustomDropdown
            options={[
              { label: 'Any Capacity', value: '' },
              { label: 'Up to 10 kW', value: '0-10' },
              { label: '10 - 50 kW', value: '10-50' },
              { label: '50+ kW', value: '50+' },
            ]}
            placeholder="Any Capacity"
            value={capacityFilter}
            onChange={setCapacityFilter}
            variant="light"
          />
        </div>
        <button
          type="button"
          className={`vm-filter ${savedOnly ? 'active' : ''}`}
          onClick={() => setSavedOnly((s) => !s)}
          style={{ height: '38px', boxSizing: 'border-box', padding: '0 14px', fontSize: '13px', display: 'inline-flex', alignItems: 'center' }}
        >
          Saved
        </button>
      </div>

      {loading && <VendorEmptyState loading title="Loading opportunities..." />}
      {!loading && error && <p style={{ padding: '18px', textAlign: 'center', color: '#dc2626', fontSize: '13px' }}>{error}</p>}
      {!loading && !error && visible.length === 0 && (
        <VendorEmptyState
          title={tab === 'amc' ? 'No matching AMC opportunities found' : 'No matching job opportunities found'}
          description="Try adjusting your city, type, capacity, or saved filters to see more results."
        />
      )}

      {/* Cards */}
      {!loading && visible.map((o) => {
        const key = `${tab}-${o.id}`;
        const meta = statusMeta[o.status] || statusMeta.new;
        return (
          <article key={key} className="vm-card">
            <div className="vo-top">
              <span className={`vo-status ${meta.cls}`}>{meta.label}</span>
              <span className="vo-time">
                <span className="vo-time-icon"><ClockIcon /></span>
                {o.countdown || o.time}
              </span>
            </div>

            <div className="vm-card-top">
              <span className={`vm-icon-box ${tab === 'amc' ? 'blue' : 'green'}`}><Icon /></span>
              <div className="vm-card-info">
                <h3 className="vm-card-title">{o.title}</h3>
                <p className="vm-card-meta">
                  {o.specs}{o.requirementCode ? ` • ${o.requirementCode}` : ''}
                </p>
              </div>
              {o.status === 'new' && (
                <button
                  type="button"
                  className={`vm-bookmark ${o.isSaved ? 'saved' : ''}`}
                  onClick={() => toggleSave(o)}
                  aria-label="Save"
                >
                  <BookmarkIcon filled={o.isSaved} />
                </button>
              )}
            </div>

            {o.status === 'rejected' && o.rejectReason && (
              <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#b91c1c', background: '#fef2f2', padding: '6px 10px', borderRadius: '6px' }}>
                Rejection reason: {o.rejectReason}
              </p>
            )}

            {o.status === 'new' && <BidsInfo bids={o.bids} />}

            {(o.status === 'pending' || o.status === 'approved' || o.status === 'rejected') && (
              <div className="vm-card-row">
                <BidsInfo bids={o.bids} />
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

function formatRelativeLabelFallback(dt) {
  if (!dt) return 'Today';
  const diffDays = Math.floor((Date.now() - new Date(dt).getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1 Day Ago';
  return `${diffDays} Days Ago`;
}
