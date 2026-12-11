import React from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import B2BPageHead from './B2BPageHead';
import { Section, BiddingDetails, BidRequirement, RequiredDocsCard, VendorDetails } from './B2BReviewParts';
import {
  CheckBigIcon, LeafIcon, WhatsAppIcon, CopyIcon, DocIcon, ShieldIcon, WalletIcon, ChevronRightIcon,
} from './B2BIcons';
import { formatINR, formatINRShort } from '../../utils/formatters.js';

const methods = {
  platform: { Icon: LeafIcon, cls: 'platform', title: 'On Zero Bills', sub: 'The project stays securely on the platform.' },
  outside: { Icon: WhatsAppIcon, cls: 'whatsapp', title: 'Outside Zero Bills', sub: "You'd chosen out of platform method." },
};

const menus = {
  platform: [
    { key: 'details', label: 'View Project Details', Icon: DocIcon },
    { key: 'dispute', label: 'Raise a Dispute', Icon: ShieldIcon },
  ],
  outside: [{ key: 'details', label: 'View Project Details', Icon: DocIcon }],
};

/* Completed project. request.method = 'platform' | 'outside'
   viewer: 'customer' (payment details + vendor) | 'vendor' (Check Revenue + customer) */
export default function B2BProjectCompleted({
  request, detail = null, viewer = 'customer', onBack, onViewDetails, onDispute, onCheckRevenue,
}) {
  const isVendor = viewer === 'vendor';
  const order = detail?.order || null;
  const method = (order?.method || request?.method) === 'outside' ? 'outside' : 'platform';
  const m = methods[method];
  const MethodIcon = m.Icon;

  const bidData = detail?.myBid || detail?.receivedBids?.find((b) => b.status === 'won') || detail?.receivedBids?.[0] || null;
  const itemAmount = Number(order?.totalAmount ?? bidData?.amountNum ?? request?.totalAmount ?? 0);
  const discount = Number(order?.discountAmount ?? request?.discountAmount ?? 0);
  const total = Number(order?.paidAmount ?? (itemAmount - discount));
  const txnId = order?.txnId || request?.txnId || '';

  const person = isVendor ? (order?.buyer || detail?.postedBy) : (order?.seller || bidData);

  const handleMenu = (key) => {
    if (key === 'details' && onViewDetails) onViewDetails(request);
    if (key === 'dispute' && onDispute) onDispute({ ...request, orderId: order?.id || request?.id });
  };

  const copyTxn = () => {
    if (navigator.clipboard && txnId) navigator.clipboard.writeText(txnId);
  };

  return (
    <section className="b2b-page">
      <B2BPageHead
        title="Project Completed"
        subtitle={`${request.category} • ${request.city}`}
        onBack={onBack}
        menuItems={menus[method]}
        onMenuSelect={handleMenu}
      />

      <div className="b2b-body">
        <section className="b2b-section b2b-hero-card">
          <div className="b2b-hero">
            <div className="b2b-hero-ring">
              <div className="b2b-hero-circle"><CheckBigIcon /></div>
            </div>
          </div>
          <h3 className="b2b-hero-title">Project Fully Completed</h3>
          <p className="b2b-hero-text">
            Your B2B solar supply order has been successfully configured, delivered, and handed over.
          </p>

          <div className="b2b-method">
            <p className="b2b-section-label">SELECTED METHOD</p>
            <div className="b2b-row">
              <span className={`b2b-final-icon ${m.cls}`}><MethodIcon /></span>
              <div className="b2b-row-text">
                <b>{m.title}</b>
                <small>{m.sub}</small>
              </div>
            </div>
          </div>
        </section>

        {!isVendor && method === 'platform' && (
          <Section>
            <div className="b2b-bid-top">
              <p className="b2b-section-label">PAYMENT DETAILS</p>
              {txnId && (
                <button type="button" className="b2b-txn" onClick={copyTxn} aria-label="Copy transaction id">
                  {txnId}
                  <span className="b2b-txn-icon"><CopyIcon /></span>
                </button>
              )}
            </div>
            <div className="b2b-pay-row"><span>Item Amount</span><span>{formatINR(itemAmount)}</span></div>
            {discount > 0 && (
              <div className="b2b-pay-row green"><span>Discount</span><span>-{formatINR(discount)}</span></div>
            )}
            <div className="b2b-sep" />
            <div className="b2b-pay-row total"><span>Total Paid Amount</span><span>{formatINR(total)}</span></div>
          </Section>
        )}

        <BiddingDetails
          amount={bidData?.amount || formatINRShort(itemAmount)}
          level={bidData?.level || 1}
          badge={order?.status === 'disputed' ? 'DISPUTED' : 'COMPLETED'}
          badgeCls={order?.status === 'disputed' ? 'lost' : 'won'}
        >
          {isVendor && (
            <button type="button" className="b2b-revenue" onClick={() => onCheckRevenue && onCheckRevenue(request)}>
              <span className="b2b-revenue-left">
                <span className="b2b-revenue-icon"><WalletIcon /></span>
                Check Revenue
              </span>
              <span className="b2b-revenue-arrow"><ChevronRightIcon /></span>
            </button>
          )}
        </BiddingDetails>

        {bidData?.lines?.length > 0 && <BidRequirement lines={bidData.lines} />}
        <RequiredDocsCard docs={bidData?.requiredDocs || detail?.docs || []} notes={bidData?.notes || detail?.notes || ''} />

        {person && (
          isVendor ? (
            <VendorDetails vendor={{ ...person, vendor: person.vendor || person.name }} label="MORE ABOUT CUSTOMER" withContact={false} />
          ) : (
            <>
              <h3 className="b2b-more-info">MORE INFORMATION</h3>
              <VendorDetails vendor={person} withContact={Boolean(person.contact)} />
            </>
          )
        )}
      </div>
    </section>
  );
}
