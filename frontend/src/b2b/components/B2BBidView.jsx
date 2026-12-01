import React from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import B2BPageHead from './B2BPageHead';
import { BiddingDetails, BidRequirement, RequiredDocsCard, VendorDetails } from './B2BReviewParts';
import { bidDetail } from './b2bOpportunityData';

/* Ek vendor ki bid ka detail (requester ka view) */
export default function B2BBidView({ request, bid, onBack, onRaiseQuestion, onFinalize }) {
  return (
    <section className="b2b-page">
      <B2BPageHead title="Review Opportunity" subtitle={`${request.category} • ${request.city}`} onBack={onBack} />

      <div className="b2b-body">
        <BiddingDetails amount={bid.amount} level={bid.level} chips={bidDetail.chips} />
        <BidRequirement lines={bidDetail.lines} />
        <RequiredDocsCard docs={bidDetail.requiredDocs} notes={bidDetail.notes} />

        <h3 className="b2b-more-info">MORE INFORMATION</h3>
        <VendorDetails vendor={bid} />
      </div>

      <div className="b2b-footer">
        <button type="button" className="vm-btn outline" onClick={() => onRaiseQuestion(bid)}>
          Raise a question
        </button>
        <button type="button" className="vm-btn solid" onClick={() => onFinalize(bid)}>
          Finalize Vendor
        </button>
      </div>
    </section>
  );
}
