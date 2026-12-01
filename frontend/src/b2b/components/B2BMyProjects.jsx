import React, { useState, useEffect, useRef } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../../vendor/styles/VendorOpportunities.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import '../../vendor/styles/VendorResponsive.css';
import { ItemChips } from './B2BParts';
import B2BProjectCompleted from './B2BProjectCompleted';
import B2BDisputeModal from './B2BDisputeModal';
import B2BSuccessScreen from './B2BSuccessScreen';
import { HourglassIcon } from './B2BIcons';
import { projectsData } from './b2bOpportunityData';

/* My Projects: OPPORTUNITIES (vendor) | REQUESTED (customer)
   screen: list | project */
export default function B2BMyProjects() {
  const [tab, setTab] = useState('opps');
  const [screen, setScreen] = useState({ name: 'list' });
  const [disputing, setDisputing] = useState(null);
  const [disputeDone, setDisputeDone] = useState(false);
  const topRef = useRef(null);

  useEffect(() => {
    const el = topRef.current;
    if (!el) return;
    const main = el.closest('.vd-main');
    if (main) main.scrollTop = 0;
  }, [screen]);

  const goList = () => setScreen({ name: 'list' });

  const handleViewDetails = (project) => {
    // TODO: project ka poora detail page
  };

  const handleCheckRevenue = (project) => {
    // TODO: revenue page kholein
  };

  const items = projectsData[tab];

  let content;
  if (screen.name === 'project') {
    content = (
      <B2BProjectCompleted
        request={screen.project}
        viewer={screen.viewer}
        onBack={goList}
        onViewDetails={handleViewDetails}
        onDispute={setDisputing}
        onCheckRevenue={handleCheckRevenue}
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

        {items.length === 0 && <p className="b2b-empty">No projects found</p>}

        {items.map((p) => (
          <article
            key={p.id}
            className="vm-card b2b-clickable"
            onClick={() => setScreen({ name: 'project', project: p, viewer: tab === 'opps' ? 'vendor' : 'customer' })}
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
                  <small>Completed on</small>
                  <b>{p.completedOn}</b>
                </div>
                <span className="b2b-progress-pct">100% Completed</span>
              </div>
              <div className="b2b-progress"><span style={{ width: '100%' }} /></div>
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