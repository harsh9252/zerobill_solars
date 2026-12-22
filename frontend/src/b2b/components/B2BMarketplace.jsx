import React, { useState, useEffect, useCallback } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../../vendor/styles/VendorResponsive.css';
import { BackIcon, DotsIcon } from './B2BIcons';
import B2BMarketCard from './B2BMarketCard';
import B2BReportModal from './B2BReportModal';
import B2BDeleteModal from './B2BDeleteModal';
import { listB2bListings, deleteB2bListing } from '../../api/b2b.js';
import VendorEmptyState from '../../vendor/components/VendorEmptyState';

/* Explore Marketplace page: All | My Post */
export default function B2BMarketplace({ onBack, onOpenPost, onEditPost }) {
  const [tab, setTab] = useState('all');
  const [posts, setPosts] = useState([]);
  const [totals, setTotals] = useState({ all: 0, mine: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reporting, setReporting] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const loadListings = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await listB2bListings({ tab });
      setPosts(res?.items || []);
      setTotals({
        all: Number(res?.totalAll || 0),
        mine: Number(res?.totalMine || 0),
      });
    } catch (err) {
      setError(err.message || 'Failed to load marketplace posts');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const filters = [
    { key: 'all', label: `All (${totals.all})` },
    { key: 'mine', label: `My Post (${totals.mine})` },
  ];

  const handleDelete = async (post) => {
    try {
      await deleteB2bListing(post.id);
      setDeleting(null);
      await loadListings();
    } catch (err) {
      setError(err.message || 'Failed to delete post');
      setDeleting(null);
    }
  };

  return (
    <section className="b2b-page">
      <div className="b2b-page-head">
        <button type="button" className="b2b-back" aria-label="Back" onClick={onBack}>
          <BackIcon />
        </button>
        <h2 className="b2b-page-title">Explore Marketplace</h2>
        <button type="button" className="b2b-page-dots" aria-label="Refresh" onClick={loadListings}>
          <DotsIcon />
        </button>
      </div>

      <div className="b2b-page-body">
        <div className="vm-filters">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`vm-filter ${tab === f.key ? 'active' : ''}`}
              onClick={() => setTab(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading && <VendorEmptyState loading title="Loading marketplace posts..." />}
        {!loading && error && <p className="b2b-empty" style={{ color: '#dc2626' }}>{error}</p>}
        {!loading && !error && posts.length === 0 && (
          <VendorEmptyState
            title="No posts found"
            description={tab === 'mine' ? 'You have not created any marketplace listings yet.' : 'No marketplace listings are available right now.'}
          />
        )}

        {!loading && !error && posts.map((p) => (
          <B2BMarketCard
            key={p.id}
            post={p}
            mine={tab === 'mine' || p.mine}
            onOpen={onOpenPost}
            onReport={setReporting}
            onEdit={onEditPost}
            onDelete={setDeleting}
          />
        ))}
      </div>

      {reporting && <B2BReportModal targetType="listing" post={reporting} onClose={() => setReporting(null)} />}
      {deleting && (
        <B2BDeleteModal post={deleting} onClose={() => setDeleting(null)} onConfirm={handleDelete} />
      )}
    </section>
  );
}
