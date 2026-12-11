import React from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import B2BPageHead from './B2BPageHead';
import { Section, BiddingDetails, BidRequirement } from './B2BReviewParts';
import { useSetting } from '../../hooks/useSettings.js';
import { formatINR } from '../../utils/formatters.js';

/* "Proceed on Platform" ke baad payment details + Pay Now */
export default function B2BPayment({ request, bid, order, paying = false, onBack, onPay }) {
  const { value: configuredDiscountPct } = useSetting('b2b_platform_discount_percent');
  const discountPct = Number(configuredDiscountPct ?? 5);
  const itemAmount = Number(order?.totalAmount ?? bid?.amountNum ?? 0);
  const discount = Number(order?.discountAmount ?? Math.round((itemAmount * discountPct) / 100));
  const total = Number(order?.payableAmount ?? (itemAmount - discount));

  return (
    <section className="b2b-page">
      <B2BPageHead title="Review Opportunity" subtitle={`${request.category} • ${request.city}`} onBack={onBack} />

      <div className="b2b-body">
        <BiddingDetails amount={bid.amount} level={bid.level} chips={bid.chips || []} />
        <BidRequirement lines={bid.lines || []} />

        <Section label="PAYMENT DETAILS">
          <div className="b2b-pay-row">
            <span>Item Amount</span>
            <span>{formatINR(itemAmount)}</span>
          </div>
          <div className="b2b-pay-row green">
            <span>Discount({discountPct}%)</span>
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
          <b>{formatINR(total)}</b>
        </div>
        <button type="button" className="vm-btn solid b2b-paybtn" disabled={paying} onClick={() => onPay(total)}>
          {paying ? 'Processing...' : 'Pay Now'}
        </button>
      </div>
    </section>
  );
}
