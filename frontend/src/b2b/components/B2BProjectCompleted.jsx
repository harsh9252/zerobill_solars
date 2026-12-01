import React from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import B2BPageHead from './B2BPageHead';
import { Section, BiddingDetails, BidRequirement, RequiredDocsCard, VendorDetails } from './B2BReviewParts';
import {
  CheckBigIcon, LeafIcon, WhatsAppIcon, CopyIcon, DocIcon, ShieldIcon, WalletIcon, ChevronRightIcon,
} from './B2BIcons';
import { bidDetail, receivedBids, formatINR } from './b2bOpportunityData';

const PLATFORM_DISCOUNT = 0.05;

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
  request, viewer = 'customer', onBack, onViewDetails, onDispute, onCheckRevenue,
}) {
  const isVendor = viewer === 'vendor';
  const method = request.method === 'outside' ? 'outside' : 'platform';
  const m = methods[method];
  const MethodIcon = m.Icon;

  const itemAmount = bidDetail.amountNum;
  const discount = Math.round(itemAmount * PLATFORM_DISCOUNT);
  const total = itemAmount - discount;

  const person = receivedBids[0]; // TODO: API se vendor / customer ka data

  const handleMenu = (key) => {
    if (key === 'details' && onViewDetails) onViewDetails(request);
    if (key === 'dispute' && onDispute) onDispute(request);
  };

  const copyTxn = () => {
    if (navigator.clipboard) navigator.clipboard.writeText(request.txnId || '');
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
            Your residential solar installation has been successfully configured, certified, and handed over.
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
              <button type="button" className="b2b-txn" onClick={copyTxn} aria-label="Copy transaction id">
                {request.txnId}
                <span className="b2b-txn-icon"><CopyIcon /></span>
              </button>
            </div>
            <div className="b2b-pay-row"><span>Item Amount</span><span>{formatINR(itemAmount)}</span></div>
            <div className="b2b-pay-row green"><span>Discount(5%)</span><span>-{formatINR(discount)}</span></div>
            <div className="b2b-sep" />
            <div className="b2b-pay-row total"><span>Total Paid Amount</span><span>{formatINR(total)}</span></div>
          </Section>
        )}

        <BiddingDetails amount={bidDetail.amount} level={bidDetail.level} badge="BID LOST" badgeCls="lost">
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

        <BidRequirement lines={bidDetail.lines} />
        <RequiredDocsCard docs={bidDetail.requiredDocs} notes={bidDetail.notes} />

        {isVendor ? (
          <VendorDetails vendor={person} label="MORE ABOUT CUSTOMER" />
        ) : (
          <>
            <h3 className="b2b-more-info">MORE INFORMATION</h3>
            <VendorDetails vendor={person} />
          </>
        )}
      </div>
    </section>
  );
}