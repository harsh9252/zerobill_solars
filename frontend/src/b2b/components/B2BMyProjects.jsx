import React, { useState, useEffect, useRef, useCallback } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../../vendor/styles/VendorOpportunities.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import '../../vendor/styles/VendorResponsive.css';
import { ItemChips } from './B2BParts';
import B2BProjectCompleted from './B2BProjectCompleted';
import B2BDisputeModal from './B2BDisputeModal';
import B2BSuccessScreen from './B2BSuccessScreen';
import VendorEmptyState from '../../vendor/components/VendorEmptyState';
import { HourglassIcon } from './B2BIcons';
import { listB2bOrders, getB2bRequirementDetail } from '../../api/b2b.js';

/* My Projects: OPPORTUNITIES (vendor) | REQUESTED (customer)
   screen: list | project */
export default function B2BMyProjects({ onCheckRevenue }) {
  const [tab, setTab] = useState('opps');
  const [orders, setOrders] = useState({ opps: [], requested: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [screen, setScreen] = useState({ name: 'list' });
  const [disputing, setDisputing] = useState(null);
  const [disputeDone, setDisputeDone] = useState(false);
  const topRef = useRef(null);

  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [oppsRes, reqRes] = await Promise.all([
        listB2bOrders('opps'),
        listB2bOrders('requested'),
      ]);
      setOrders({
        opps: oppsRes?.items || [],
        requested: reqRes?.items || [],
      });
    } catch (err) {
      setError(err.message || 'Failed to load B2B projects');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const el = topRef.current;
    if (!el) return;
    const main = el.closest('.vd-main');
    if (main) main.scrollTop = 0;
  }, [screen]);

  const goList = () => setScreen({ name: 'list' });

  const openProject = async (p) => {
    try {
      const detail = await getB2bRequirementDetail(p.requirementId);
      setScreen({
        name: 'project',
        project: p,
        detail,
        viewer: tab === 'opps' ? 'vendor' : 'customer',
      });
    } catch (err) {
      setError(err.message || 'Failed to load project details');
    }
  };

  const items = orders[tab] || [];

  let content;
  if (screen.name === 'project') {
    content = (
      <B2BProjectCompleted
        request={screen.project}
        detail={screen.detail}
        viewer={screen.viewer}
        onBack={goList}
        onViewDetails={goList}
        onDispute={setDisputing}
        onCheckRevenue={() => onCheckRevenue && onCheckRevenue()}
      />
    );
  } else {
    content = (
      <>
        <div className="vo-tabs">
          <button type="button" className={`vo-tab ${tab === 'opps' ? 'active' : ''}`} onClick={() => setTab('opps')}>
            OPPORTUNITIES
          </button>
          <button type="button" className={`vo-tab ${tab === 'requested' ? 'active' : ''}`} onClick={() => setTab('requested')}>
            REQUESTED
          </button>
        </div>

        {loading && <VendorEmptyState loading title="Loading projects..." />}
        {!loading && error && <p className="b2b-empty" style={{ color: '#dc2626' }}>{error}</p>}
        {!loading && !error && items.length === 0 && (
          <VendorEmptyState
            title="No projects found"
            description={
              tab === 'requested'
                ? 'Projects started from your posted B2B requests will appear here.'
                : 'Projects awarded to your B2B bids will appear here.'
            }
          />
        )}

        {items.map((p) => (
          <article
            key={p.id}
            className="vm-card b2b-clickable"
            onClick={() => openProject(p)}
          >
            <div className="vm-card-info">
              <h3 className="vm-card-title">{p.title}</h3>
              <p className="vm-card-meta">{p.specs} • {p.time}</p>
            </div>

            <ItemChips items={p.items} />

            <div className="vm-divider" />
            <div className="b2b-progress-wrap">
              <div className="b2b-progress-row">
                <div className="b2b-progress-date">
                  <small>{p.status === 'completed' ? 'Completed on' : 'Order Status'}</small>
                  <b>{p.status === 'completed' ? p.completedOn : p.status.replace('_', ' ').toUpperCase()}</b>
                </div>
                <span className="b2b-progress-pct">
                  {p.status === 'completed' ? '100% Completed' : 'In Progress'}
                </span>
              </div>
              <div className="b2b-progress">
                <span style={{ width: p.status === 'completed' ? '100%' : '50%' }} />
              </div>
            </div>
          </article>
        ))}
      </>
    );
  }

  return (
    <>
      <span ref={topRef} style={{ display: 'none' }} />
      {content}

      {disputing && (
        <B2BDisputeModal
          project={disputing}
          onClose={() => setDisputing(null)}
          onSubmit={() => {
            setDisputing(null);
            setDisputeDone(true);
            loadOrders();
          }}
        />
      )}

      {disputeDone && (
        <B2BSuccessScreen
          Icon={HourglassIcon}
          title="Dispute Submitted Successfully"
          text="Your dispute has been submitted to our support team. We'll review your case and notify you once there is an update."
          buttonLabel="Go Back"
          onClick={() => setDisputeDone(false)}
        />
      )}
    </>
  );
}
