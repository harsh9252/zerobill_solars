import React, { useState, useEffect, useCallback } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../../vendor/styles/VendorOpportunities.css';
import '../styles/B2BDashboard.css';
import '../../vendor/styles/VendorResponsive.css';
import { BookmarkIcon, ChevronRightIcon } from './B2BIcons';
import { BidsInfo, ItemChips } from './B2BParts';
import B2BMarketCard from './B2BMarketCard';
import B2BReportModal from './B2BReportModal';
import B2BDeleteModal from './B2BDeleteModal';
import VendorEmptyState from '../../vendor/components/VendorEmptyState';
import {
  listB2bRequirements,
  listB2bListings,
  saveB2bRequirement,
  unsaveB2bRequirement,
  deleteB2bListing,
} from '../../api/b2b.js';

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
export default function B2BMain({
  onViewAllMarketplace,
  onViewAllOpportunities,
  onOpenOpportunity,
  onEditPost,
}) {
  const [activeFilter, setActiveFilter] = useState('all');
  const [opportunities, setOpportunities] = useState([]);
  const [marketPosts, setMarketPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reporting, setReporting] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const loadFeed = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [oppsRes, listRes] = await Promise.all([
        listB2bRequirements({ scope: 'opportunities', limit: 6 }),
        listB2bListings({ tab: 'all', limit: 6 }),
      ]);
      setOpportunities((oppsRes?.items || []).filter((o) => o.status === 'new'));
      setMarketPosts(listRes?.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load B2B feed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const filters = [
    { key: 'all', label: 'All' },
    { key: 'opps', label: 'New Opportunities', count: opportunities.length },
    { key: 'market', label: 'Marketplace', count: marketPosts.length },
  ];

  const show = (key) => activeFilter === 'all' || activeFilter === key;

  const toggleSave = async (item) => {
    try {
      if (item.isSaved) {
        await unsaveB2bRequirement(item.id);
        setOpportunities((list) => list.map((o) => (o.id === item.id ? { ...o, isSaved: false } : o)));
      } else {
        await saveB2bRequirement(item.id);
        setOpportunities((list) => list.map((o) => (o.id === item.id ? { ...o, isSaved: true } : o)));
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteListing = async (post) => {
    try {
      await deleteB2bListing(post.id);
      setDeleting(null);
      await loadFeed();
    } catch {
      setDeleting(null);
    }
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

      {loading && <VendorEmptyState loading title="Loading B2B dashboard..." />}
      {!loading && error && <p className="b2b-empty" style={{ color: '#dc2626' }}>{error}</p>}

      {/* New Opportunities */}
      {!loading && !error && show('opps') && (
        <section className="vm-section">
          <SectionHeader title="NEW OPPORTUNITIES" onViewAll={onViewAllOpportunities} />
          {opportunities.length === 0 && (
            <VendorEmptyState
              title="No new opportunities right now"
              description="New B2B requirements posted by other businesses will appear here."
            />
          )}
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
                    className={`vm-bookmark big ${o.isSaved ? 'saved' : ''}`}
                    onClick={() => toggleSave(o)}
                    aria-label="Save"
                  >
                    <BookmarkIcon filled={Boolean(o.isSaved)} />
                  </button>
                </div>

                <ItemChips items={o.items} />
                <BidsInfo bidders={o.bidders} bids={o.bids} />

                <div className="vm-actions">
                  <button type="button" className="vm-btn solid" onClick={() => onOpenOpportunity && onOpenOpportunity(o, true)}>
                    Submit Bid
                  </button>
                  <button type="button" className="vm-btn outline" onClick={() => onOpenOpportunity && onOpenOpportunity(o, false)}>
                    View Details
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Marketplace */}
      {!loading && !error && show('market') && (
        <section className="vm-section">
          <SectionHeader title="MARKETPLACE" onViewAll={onViewAllMarketplace} />
          {marketPosts.length === 0 && (
            <VendorEmptyState
              title="No marketplace listings yet"
              description="B2B solar equipment and service listings will appear here once posted."
            />
          )}
          {marketPosts.map((p) => (
            <B2BMarketCard
              key={p.id}
              post={p}
              mine={p.mine}
              onOpen={onViewAllMarketplace}
              onReport={setReporting}
              onEdit={onEditPost}
              onDelete={setDeleting}
            />
          ))}
        </section>
      )}

      {reporting && <B2BReportModal targetType="listing" post={reporting} onClose={() => setReporting(null)} />}
      {deleting && <B2BDeleteModal post={deleting} onClose={() => setDeleting(null)} onConfirm={handleDeleteListing} />}
    </>
  );
}
