import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import B2BDisputeModal from './B2BDisputeModal';
import B2BSuccessScreen from './B2BSuccessScreen';
import B2BProjectCompleted from './B2BProjectCompleted';
import B2BProjectCancelled from './B2BProjectCancelled';
import {
  listB2bRequirements,
  getB2bRequirementDetail,
  saveB2bRequirement,
  unsaveB2bRequirement,
  finalizeB2bRequirement,
  payB2bOrder,
} from '../../api/b2b.js';
import { formatINR, formatLakh } from '../../utils/formatters.js';

/* My Marketplace: NEW OPPORTUNITIES | MY REQUESTS
   screen: list | review | bids | bid | pay | completed | cancelled */
export default function B2BMyMarketplace({
  initialOpportunity = null,
  onClearInitialOpportunity,
  onPostRequirement,
  onOpenChat,
  onOpenProjects,
  onNeedHelp,
}) {
  const [tab, setTab] = useState('opps');
  const [opps, setOpps] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');
  const [screen, setScreen] = useState(() =>
    initialOpportunity
      ? { name: 'review', item: initialOpportunity, startWithBid: Boolean(initialOpportunity.startWithBid) }
      : { name: 'list' }
  );
  const [finalizing, setFinalizing] = useState(null); // { request, bid }
  const [contactInfo, setContactInfo] = useState(null);
  const [paidAmount, setPaidAmount] = useState(null);
  const [paying, setPaying] = useState(false);
  const [disputing, setDisputing] = useState(null);
  const topRef = useRef(null);

  useEffect(() => {
    if (initialOpportunity) {
      setScreen({
        name: 'review',
        item: initialOpportunity,
        startWithBid: Boolean(initialOpportunity.startWithBid),
      });
      if (onClearInitialOpportunity) onClearInitialOpportunity();
    }
  }, [initialOpportunity, onClearInitialOpportunity]);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [oppsRes, reqsRes] = await Promise.all([
        listB2bRequirements({ scope: 'opportunities' }),
        listB2bRequirements({ scope: 'mine' }),
      ]);
      setOpps(oppsRes?.items || []);
      setRequests(reqsRes?.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load marketplace data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Screen badalne par scroll upar le jao
  useEffect(() => {
    const el = topRef.current;
    if (!el) return;
    const main = el.closest('.vd-main');
    const layout = el.closest('.vd-layout');
    if (main) main.scrollTop = 0;
    if (layout) layout.scrollTop = 0;
  }, [screen]);

  const goList = () => {
    setScreen({ name: 'list' });
    loadAll();
  };

  const updateOpp = (id, patch) =>
    setOpps((list) => list.map((o) => (o.id === id ? { ...o, ...patch } : o)));

  const handleToggleSave = async (item) => {
    try {
      if (item.isSaved) {
        await unsaveB2bRequirement(item.id);
        updateOpp(item.id, { isSaved: false });
      } else {
        await saveB2bRequirement(item.id);
        updateOpp(item.id, { isSaved: true });
      }
    } catch {
      // ignore
    }
  };

  const handleViewProject = () => {
    if (onOpenProjects) onOpenProjects();
  };

  const handleChat = () => {
    if (onOpenChat) onOpenChat();
  };

  const handleAsk = (bid) => {
    if (screen.request) {
      setScreen({ name: 'bid', request: screen.request, bid, detail: screen.detail });
    } else if (onOpenChat) {
      onOpenChat();
    }
  };

  const handleRequestOpen = async (request) => {
    try {
      setDetailLoading(true);
      const detail = await getB2bRequirementDetail(request.id);
      if (request.status === 'completed') setScreen({ name: 'completed', request, detail });
      else if (request.status === 'cancelled') setScreen({ name: 'cancelled', request, detail });
      else setScreen({ name: 'bids', request, detail });
    } catch (err) {
      setError(err.message || 'Failed to open request');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleFinalizeMethod = async (method) => {
    if (!finalizing) return;
    const { request, bid } = finalizing;
    try {
      const res = await finalizeB2bRequirement(request.id, { bidId: bid.id, method });
      setFinalizing(null);
      if (method === 'platform') {
        setScreen({ name: 'pay', request, bid, order: res });
      } else {
        setContactInfo({
          name: res.sellerName || bid.vendor,
          phone: res.sellerPhone ? `+91 ${res.sellerPhone}` : bid.contact,
        });
      }
    } catch (err) {
      setError(err.message || 'Failed to finalize vendor');
      setFinalizing(null);
    }
  };

  const handlePay = async (amount) => {
    const orderId = screen.order?.orderId || screen.order?.id;
    if (!orderId || paying) return;
    try {
      setPaying(true);
      await payB2bOrder(orderId);
      setPaidAmount(amount);
    } catch (err) {
      setError(err.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  };

  const handleContactDone = () => {
    setContactInfo(null);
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
        onNeedHelp={onNeedHelp}
        onBidSubmitted={(item, total) => updateOpp(item.id, { status: 'pending', yourBid: formatLakh(total) })}
        onBidDeleted={(item) => updateOpp(item.id, { status: 'new', yourBid: undefined })}
        onExplore={goList}
      />
    );
  } else if (screen.name === 'bids') {
    content = (
      <B2BBidsReceived
        request={screen.request}
        receivedBids={screen.detail?.receivedBids || []}
        loading={detailLoading}
        onBack={goList}
        onViewBid={(bid) => setScreen({ name: 'bid', request: screen.request, bid, detail: screen.detail })}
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
        onBack={() => setScreen({ name: 'bids', request: screen.request, detail: screen.detail })}
        onRaiseQuestion={handleChat}
        onFinalize={(bid) => setFinalizing({ request: screen.request, bid })}
      />
    );
  } else if (screen.name === 'completed') {
    content = (
      <B2BProjectCompleted
        request={screen.request}
        detail={screen.detail}
        onBack={goList}
        onViewDetails={handleViewProject}
        onDispute={(req) => setDisputing(req)}
      />
    );
  } else if (screen.name === 'cancelled') {
    content = <B2BProjectCancelled request={screen.request} detail={screen.detail} onBack={goList} />;
  } else if (screen.name === 'pay') {
    content = (
      <B2BPayment
        request={screen.request}
        bid={screen.bid}
        order={screen.order}
        paying={paying}
        onBack={() => setScreen({ name: 'bid', request: screen.request, bid: screen.bid, detail: screen.detail })}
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

        {error && <p className="b2b-empty" style={{ color: '#dc2626' }}>{error}</p>}

        {tab === 'opps' ? (
          <B2BOpportunityList
            items={opps}
            loading={loading}
            onToggleSave={handleToggleSave}
            onSubmitBid={(item) => setScreen({ name: 'review', item, startWithBid: true })}
            onViewDetails={(item) => setScreen({ name: 'review', item, startWithBid: false })}
            onViewProject={handleViewProject}
          />
        ) : (
          <B2BRequestList items={requests} loading={loading} onViewDetails={handleRequestOpen} />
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
          onPlatform={() => handleFinalizeMethod('platform')}
          onOutside={() => handleFinalizeMethod('outside')}
        />
      )}

      {disputing && (
        <B2BDisputeModal
          project={disputing}
          onClose={() => setDisputing(null)}
          onSubmit={() => {
            setDisputing(null);
            goList();
          }}
        />
      )}

      {contactInfo && (
        <B2BSuccessScreen
          title="Vendor Contact Details Shared!"
          text={`You chose to proceed outside Zero Bills with ${contactInfo.name}${contactInfo.phone ? ` (${contactInfo.phone})` : ''}. Coordinate directly for terms and delivery.`}
          buttonLabel="Post Another Requirement"
          onClick={handleContactDone}
        />
      )}

      {paidAmount !== null && (
        <B2BSuccessScreen
          title={`Payment of ${formatINR(paidAmount)} Completed`}
          text="Your payment has been received. Your B2B order is now active on Zero Bills."
          buttonLabel="Done"
          onClick={handlePaymentDone}
        />
      )}
    </>
  );
}
