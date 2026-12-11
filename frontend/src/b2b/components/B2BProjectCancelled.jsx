import React from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import B2BPageHead from './B2BPageHead';
import { Section, RequiredDocsCard } from './B2BReviewParts';
import { CancelCircleIcon, BoltIcon } from './B2BIcons';

/* Cancelled project (My Requests > Cancelled) */
export default function B2BProjectCancelled({ request, detail = null, onBack }) {
  const lines = detail?.products?.length
    ? detail.products.map((p) => ({ name: p.name, qty: `${p.qty} ${p.unit}` }))
    : (request.rawItems || []).map((it) => ({ name: it.product, qty: `${it.qty} ${it.unit || 'Unit'}` }));

  return (
    <section className="b2b-page">
      <B2BPageHead title="Project Cancelled" subtitle={`${request.category} • ${request.city}`} onBack={onBack} />

      <div className="b2b-body">
        <section className="b2b-section b2b-hero-card cancel">
          <div className="b2b-hero">
            <div className="b2b-hero-ring">
              <div className="b2b-hero-circle"><CancelCircleIcon /></div>
            </div>
          </div>
          <h3 className="b2b-hero-title">Project Cancelled</h3>
          <p className="b2b-hero-text">This project was cancelled and is no longer active.</p>
        </section>

        <Section label="REQUIREMENT">
          {lines.map((l, i) => (
            <React.Fragment key={`${l.name}-${i}`}>
              {i > 0 && <div className="b2b-sep" />}
              <div className="b2b-row">
                <span className="b2b-icon-box"><BoltIcon /></span>
                <div className="b2b-row-text">
                  <b>{l.name}</b>
                  <small>{l.qty}</small>
                </div>
              </div>
            </React.Fragment>
          ))}
        </Section>

        <RequiredDocsCard docs={detail?.docs || []} notes={detail?.notes || ''} />

        <Section label="POSTED ON">
          <div className="b2b-row-text">
            <b>{request.postedOn}</b>
            <small>Cancelled on {request.cancelledOn}</small>
          </div>
        </Section>
      </div>
    </section>
  );
}
