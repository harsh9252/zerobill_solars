import React, { useState, useEffect, useRef } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../../vendor/styles/VendorOpportunities.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import '../../vendor/styles/VendorResponsive.css';
import B2BOpportunityList from './B2BOpportunityList';
import B2BRequestList from './B2BRequestList';
import B2BReviewOpportunity from './B2BReviewOpportunity';
import B2BBidsReceived from './B2BBidsReceived';
import B2BBidView from './B2BBidView';
import B2BPayment from './B2BPayment';
import B2BFinalizeModal from './B2BFinalizeModal';
import B2BSuccessScreen from './B2BSuccessScreen';
import B2BProjectCompleted from './B2BProjectCompleted';
import B2BProjectCancelled from './B2BProjectCancelled';
import { opportunitiesData, requestsData, formatLakh, formatINR } from './b2bOpportunityData';

/* My Marketplace: NEW OPPORTUNITIES | MY REQUESTS
   screen: list | review | bids | bid | pay | completed | cancelled */
export default function B2BMyMarketplace({ onPostRequirement }) {
  const [tab, setTab] = useState('opps');
  const [opps, setOpps] = useState(opportunitiesData);
  const [screen, setScreen] = useState({ name: 'list' });
  const [finalizing, setFinalizing] = useState(null); // { request, bid }
  const [contactDone, setContactDone] = useState(false);
  const [paidAmount, setPaidAmount] = useState(null); // payment success screen
  const topRef = useRef(null);

  // Screen badalne par scroll upar le jao
  useEffect(() => {
    const el = topRef.current;
    if (!el) return;
    const main = el.closest('.vd-main');
    const layout = el.closest('.vd-layout');
    if (main) main.scrollTop = 0;
    if (layout) layout.scrollTop = 0;
  }, [screen]);

  const goList = () => setScreen({ name: 'list' });

  const updateOpp = (id, patch) =>
    setOpps((list) => list.map((o) => (o.id === id ? { ...o, ...patch } : o)));

  const handleViewProject = (item) => {
    // TODO: project page kholein (item.id)
  };

  const handleChat = (bid) => {
    // TODO: is vendor ki chat kholein
  };

  const handleAsk = (bid) => {
    // TODO: vendor se sawal poochne ka flow
  };

  const handlePay = (amount) => {
    // TODO: payment gateway (amount); success hone par:
    setPaidAmount(amount);
  };

  const handleViewProjectDetails = (request) => {
    // TODO: project ka poora detail page
  };

  const handleDispute = (request) => {
    // TODO: Raise a Dispute flow
  };

  // My Requests card: status ke hisaab se screen kholo
  const handleRequestOpen = (request) => {
    if (request.status === 'completed') setScreen({ name: 'completed', request });
    else if (request.status === 'cancelled') setScreen({ name: 'cancelled', request });
    else setScreen({ name: 'bids', request });
  };

  const handleContactDone = () => {
    setContactDone(false);
    goList();
    if (onPostRequirement) onPostRequirement();
  };

  const handlePaymentDone = () => {
    setPaidAmount(null);
    goList();
  };

  let content;

  if (screen.name === 'review') {
    content = (
      <B2BReviewOpportunity
        item={screen.item}
        startWithBid={screen.startWithBid}
        onBack={goList}
        onBidSubmitted={(item, total) => updateOpp(item.id, { status: 'pending', yourBid: formatLakh(total) })}
        onBidDeleted={(item) => updateOpp(item.id, { status: 'new', yourBid: undefined })}
        onExplore={goList}
      />
    );
  } else if (screen.name === 'bids') {
    content = (
      <B2BBidsReceived
        request={screen.request}
        onBack={goList}
        onViewBid={(bid) => setScreen({ name: 'bid', request: screen.request, bid })}
        onAsk={handleAsk}
        onChat={handleChat}
        onFinalize={(bid) => setFinalizing({ request: screen.request, bid })}
      />
    );
  } else if (screen.name === 'bid') {
    content = (
      <B2BBidView
        request={screen.request}
        bid={screen.bid}
        onBack={() => setScreen({ name: 'bids', request: screen.request })}
        onRaiseQuestion={handleAsk}
        onFinalize={(bid) => setFinalizing({ request: screen.request, bid })}
      />
    );
  } else if (screen.name === 'completed') {
    content = (
      <B2BProjectCompleted
        request={screen.request}
        onBack={goList}
        onViewDetails={handleViewProjectDetails}
        onDispute={handleDispute}
      />
    );
  } else if (screen.name === 'cancelled') {
    content = <B2BProjectCancelled request={screen.request} onBack={goList} />;
  } else if (screen.name === 'pay') {
    content = (
      <B2BPayment
        request={screen.request}
        bid={screen.bid}
        onBack={() => setScreen({ name: 'bid', request: screen.request, bid: screen.bid })}
        onPay={handlePay}
      />
    );
  } else {
    content = (
      <>
        <div className="vo-tabs">
          <button type="button" className={`vo-tab ${tab === 'opps' ? 'active' : ''}`} onClick={() => setTab('opps')}>
            NEW OPPORTUNITIES
          </button>
          <button type="button" className={`vo-tab ${tab === 'requests' ? 'active' : ''}`} onClick={() => setTab('requests')}>
            MY REQUESTS
          </button>
        </div>

        {tab === 'opps' ? (
          <B2BOpportunityList
            items={opps}
            onSubmitBid={(item) => setScreen({ name: 'review', item, startWithBid: true })}
            onViewDetails={(item) => setScreen({ name: 'review', item, startWithBid: false })}
            onViewProject={handleViewProject}
          />
        ) : (
          <B2BRequestList items={requestsData} onViewDetails={handleRequestOpen} />
        )}
      </>
    );
  }

  return (
    <>
      <span ref={topRef} style={{ display: 'none' }} />
      {content}

      {finalizing && (
        <B2BFinalizeModal
          onClose={() => setFinalizing(null)}
          onPlatform={() => {
            setScreen({ name: 'pay', request: finalizing.request, bid: finalizing.bid });
            setFinalizing(null);
          }}
          onOutside={() => {
            // TODO: API - vendor contact request (finalizing.bid.id)
            setFinalizing(null);
            setContactDone(true);
          }}
        />
      )}

      {contactDone && (
        <B2BSuccessScreen
          title="Vendor Contact Requested!"
          text="The vendor will contact you on WhatsApp to discuss the requirement and take things forward"
          buttonLabel="Post More Opportunities"
          onClick={handleContactDone}
        />
      )}

      {paidAmount !== null && (
        <B2BSuccessScreen
          title={`Payment of ${formatINR(paidAmount)} is completed Successfully!`}
          text=""
          buttonLabel="Go Back to Vendor"
          onClick={handlePaymentDone}
        />
      )}
    </>
  );
}