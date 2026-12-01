import React from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import B2BPageHead from './B2BPageHead';
import { Section, BiddingDetails, BidRequirement } from './B2BReviewParts';
import { bidDetail, formatINR } from './b2bOpportunityData';

const PLATFORM_DISCOUNT = 0.05; // 5%

/* "Proceed on Platform" ke baad payment details + Pay Now */
export default function B2BPayment({ request, bid, onBack, onPay }) {
  const itemAmount = bid.amountNum;
  const discount = Math.round(itemAmount * PLATFORM_DISCOUNT);
  const total = itemAmount - discount;

  return (
    <section className="b2b-page">
      <B2BPageHead title="Review Opportunity" subtitle={`${request.category} • ${request.city}`} onBack={onBack} />

      <div className="b2b-body">
        <BiddingDetails amount={bid.amount} level={bid.level} chips={bidDetail.chips} />
        <BidRequirement lines={bidDetail.lines} />

        <Section label="PAYMENT DETAILS">
          <div className="b2b-pay-row">
            <span>Item Amount</span>
            <span>{formatINR(itemAmount)}</span>
          </div>
          <div className="b2b-pay-row green">
            <span>Discount(5%)</span>
            <span>-{formatINR(discount)}</span>
          </div>
          <div className="b2b-sep" />
          <div className="b2b-pay-row total">
            <span>Total Paid Amount</span>
            <span>{formatINR(total)}</span>
          </div>
        </Section>
      </div>

      <div className="b2b-paybar">
        <div className="b2b-paybar-total">
          <small>Total amount</small>
          <b>₹ {total.toLocaleString('en-IN')}</b>
        </div>
        <button type="button" className="vm-btn solid b2b-paybtn" onClick={() => onPay(total)}>
          Pay Now
        </button>
      </div>
    </section>
  );
}
