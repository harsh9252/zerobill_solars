import React, { useState } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import B2BPageHead from './B2BPageHead';
import { Section, BiddingDetails, BidRequirement } from './B2BReviewParts';
import { useSetting } from '../../hooks/useSettings.js';
import { formatINR } from '../../utils/formatters.js';
import {
  createRazorpayOrder,
  openRazorpayCheckout,
  verifyRazorpayPayment,
} from '../../api/payments.js';

/* "Proceed on Platform" ke baad payment details + Pay Now */
export default function B2BPayment({ request, bid, order, paying = false, onBack, onPay }) {
  const [rzpPaying, setRzpPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const { value: configuredDiscountPct } = useSetting('b2b_platform_discount_percent');
  const discountPct = Number(configuredDiscountPct ?? 5);
  const itemAmount = Number(order?.totalAmount ?? bid?.amountNum ?? 0);
  const discount = Number(order?.discountAmount ?? Math.round((itemAmount * discountPct) / 100));
  const total = Number(order?.payableAmount ?? (itemAmount - discount));

  const handleRazorpayPay = async () => {
    if (paying || rzpPaying) return;
    setPayError('');
    try {
      setRzpPaying(true);
      const rzpOrder = await createRazorpayOrder({
        amount: total,
        reference: `b2b_${order?.id || bid?.id || Date.now()}`,
      });
      if (rzpOrder?.provider === 'razorpay' && rzpOrder?.gatewayOrderId && rzpOrder?.keyId) {
        const rzpResp = await openRazorpayCheckout({
          keyId: rzpOrder.keyId,
          amount: rzpOrder.amount ?? total,
          orderId: rzpOrder.gatewayOrderId,
          description: `B2B Order - ${request?.category || 'Marketplace'}`,
        });
        await verifyRazorpayPayment(rzpResp);
      }
      await onPay(total);
    } catch (err) {
      setPayError(err.message || 'Payment failed');
    } finally {
      setRzpPaying(false);
    }
  };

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

      {payError && (
        <div style={{ color: '#dc2626', fontSize: 13, padding: '8px 16px', textAlign: 'right' }}>
          {payError}
        </div>
      )}

      <div className="b2b-paybar">
        <div className="b2b-paybar-total">
          <small>Total amount</small>
          <b>{formatINR(total)}</b>
        </div>
        <button type="button" className="vm-btn solid b2b-paybtn" disabled={paying || rzpPaying} onClick={handleRazorpayPay}>
          {paying || rzpPaying ? 'Processing...' : 'Pay Now'}
        </button>
      </div>
    </section>
  );
}
