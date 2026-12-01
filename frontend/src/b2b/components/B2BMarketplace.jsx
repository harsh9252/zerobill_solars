import React, { useState } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../../vendor/styles/VendorResponsive.css';
import { BackIcon, DotsIcon } from './B2BIcons';
import B2BMarketCard from './B2BMarketCard';
import B2BReportModal from './B2BReportModal';
import B2BDeleteModal from './B2BDeleteModal';
import { marketPosts, TOTAL_ALL, TOTAL_MINE } from './b2bMarketData';

/* Explore Marketplace page: All | My Post */
export default function B2BMarketplace({ onBack, onOpenPost, onEditPost }) {
  const [tab, setTab] = useState('all');
  const [posts, setPosts] = useState(marketPosts);
  const [deletedCount, setDeletedCount] = useState(0);
  const [reporting, setReporting] = useState(null); // post jise report karna hai
  const [deleting, setDeleting] = useState(null);   // post jise delete karna hai

  // Counts API se aayenge; abhi total se delete hui posts ghata rahe hain
  const filters = [
    { key: 'all', label: `All (${TOTAL_ALL - deletedCount})` },
    { key: 'mine', label: `My Post (${TOTAL_MINE - deletedCount})` },
  ];

  const visible = tab === 'mine' ? posts.filter((p) => p.mine) : posts;

  const handleDelete = (post) => {
    // TODO: API - post delete karein (post.id)
    setPosts((list) => list.filter((p) => p.id !== post.id));
    setDeletedCount((n) => n + 1);
    setDeleting(null);
  };

  const handlePageMenu = () => {
    // TODO: page ke 3-dot menu ke options
  };

  return (
    <section className="b2b-page">
      <div className="b2b-page-head">
        <button type="button" className="b2b-back" aria-label="Back" onClick={onBack}>
          <BackIcon />
        </button>
        <h2 className="b2b-page-title">Explore Marketplace</h2>
        <button type="button" className="b2b-page-dots" aria-label="More options" onClick={handlePageMenu}>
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

        {visible.length === 0 && <p className="b2b-empty">No posts found</p>}

        {visible.map((p) => (
          <B2BMarketCard
            key={p.id}
            post={p}
            mine={tab === 'mine'}
            onOpen={onOpenPost}
            onReport={setReporting}
            onEdit={onEditPost}
            onDelete={setDeleting}
          />
        ))}
      </div>

      {reporting && <B2BReportModal post={reporting} onClose={() => setReporting(null)} />}
      {deleting && (
        <B2BDeleteModal post={deleting} onClose={() => setDeleting(null)} onConfirm={handleDelete} />
      )}
    </section>
  );
}
