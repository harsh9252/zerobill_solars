import React, { useState, useEffect } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import '../../vendor/styles/VendorResponsive.css';
import B2BPageHead from './B2BPageHead';
import B2BReportModal from './B2BReportModal';
import B2BDeleteModal from './B2BDeleteModal';
import B2BSubmitBidModal from './B2BSubmitBidModal';
import B2BSuccessScreen from './B2BSuccessScreen';
import { ShieldIcon, EditIcon, TrashIcon, HelpIcon } from './B2BIcons';
import {
  PostedBy, LocationCard, RequirementCard, DocumentsCard,
  BiddingDetails, BidRequirement, RequiredDocsCard,
} from './B2BReviewParts';
import {
  getB2bRequirementDetail,
  saveB2bRequirement,
  unsaveB2bRequirement,
  submitB2bBid,
  updateB2bBid,
  deleteB2bBid,
} from '../../api/b2b.js';

const menus = {
  new: [{ key: 'report', label: 'Report Project', Icon: ShieldIcon }],
  pending: [
    { key: 'edit', label: 'Edit Bid', Icon: EditIcon },
    { key: 'delete', label: 'Delete Bid', Icon: TrashIcon },
    { key: 'help', label: 'Need Help', Icon: HelpIcon },
  ],
  other: [{ key: 'help', label: 'Need Help', Icon: HelpIcon }],
};

const badges = {
  pending: { label: 'APPROVAL PENDING', cls: 'pending' },
  lost: { label: 'BID LOST', cls: 'lost' },
  won: { label: 'BID WON', cls: 'won' },
};

/* Review Opportunity: new -> bid karo, pending/lost/won -> bid ka detail */
export default function B2BReviewOpportunity({
  item,
  startWithBid = false,
  onBack,
  onBidSubmitted,
  onBidDeleted,
  onExplore,
  onNeedHelp,
}) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState(item.status);
  const [saved, setSaved] = useState(Boolean(item.isSaved));
  const [bidOpen, setBidOpen] = useState(startWithBid && item.status === 'new');
  const [editing, setEditing] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadDetail = async () => {
    try {
      setLoading(true);
      setError('');
      const d = await getB2bRequirementDetail(item.id);
      setDetail(d);
      setSaved(Boolean(d.isSaved));
      if (d.myBid) {
        setStatus(d.myBid.status === 'won' ? 'won' : d.myBid.status === 'lost' ? 'lost' : 'pending');
      } else {
        setStatus('new');
      }
    } catch (err) {
      setError(err.message || 'Failed to load opportunity details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [item.id]);

  const isNew = status === 'new';
  const menuItems = menus[status] || menus.other;
  const subtitle = `${detail?.category || item.category} • ${detail?.city || item.city}`;

  const handleMenu = (key) => {
    if (key === 'report') setReporting(true);
    if (key === 'edit') { setModalError(''); setEditing(true); setBidOpen(true); }
    if (key === 'delete') setDeleting(true);
    if (key === 'help' && onNeedHelp) onNeedHelp();
  };

  const handleToggleSave = async () => {
    try {
      if (saved) {
        await unsaveB2bRequirement(item.id);
        setSaved(false);
      } else {
        await saveB2bRequirement(item.id);
        setSaved(true);
      }
    } catch {
      // ignore
    }
  };

  const handleBidSubmit = async ({ total, items, notes, files }) => {
    try {
      setSubmitting(true);
      setModalError('');
      if (editing && detail?.myBid?.id) {
        await updateB2bBid(detail.myBid.id, { items, notes, files });
        setBidOpen(false);
        setEditing(false);
        await loadDetail();
        return;
      }
      await submitB2bBid(item.id, { items, notes, files });
      setBidOpen(false);
      setStatus('pending');
      await loadDetail();
      if (onBidSubmitted) onBidSubmitted(item, total);
      setSuccess(true);
    } catch (err) {
      setModalError(err.message || 'Failed to submit bid');
    } finally {
      setSubmitting(false);
    }
  };

  const closeBid = () => {
    setBidOpen(false);
    setEditing(false);
    setModalError('');
  };

  const handleDeleteBid = async () => {
    if (!detail?.myBid?.id) return;
    try {
      await deleteB2bBid(detail.myBid.id);
      setDeleting(false);
      if (onBidDeleted) onBidDeleted(item);
      if (onBack) onBack();
    } catch (err) {
      setError(err.message || 'Failed to delete bid');
      setDeleting(false);
    }
  };

  const badge = badges[status];
  const bid = detail?.myBid;

  return (
    <section className="b2b-page">
      <B2BPageHead title="Review Opportunity" subtitle={subtitle} onBack={onBack} menuItems={menuItems} onMenuSelect={handleMenu} />

      <div className="b2b-body">
        {loading && <p className="b2b-empty">Loading opportunity...</p>}
        {!loading && error && <p className="b2b-empty" style={{ color: '#dc2626' }}>{error}</p>}
        {!loading && !error && detail && (
          isNew ? (
            <>
              <PostedBy posted={detail.postedBy} showSave saved={saved} onToggleSave={handleToggleSave} />
              <LocationCard location={detail.location} />
              <RequirementCard items={detail.requirement} />
              <DocumentsCard docs={detail.docs} moreDocs={0} notes={detail.notes} />
            </>
          ) : (
            <>
              {bid && (
                <>
                  <BiddingDetails
                    amount={bid.amount}
                    level={bid.level}
                    badge={badge?.label}
                    badgeCls={badge?.cls}
                    chips={bid.chips}
                  />
                  <BidRequirement lines={bid.lines} />
                  <RequiredDocsCard docs={bid.requiredDocs} notes={bid.notes} />
                </>
              )}

              <h3 className="b2b-more-info">MORE INFORMATION</h3>
              <PostedBy posted={detail.postedBy} />
              <LocationCard location={detail.location} />
              <DocumentsCard docs={detail.docs} moreDocs={0} notes={detail.notes} />
            </>
          )
        )}
      </div>

      {!loading && !error && isNew && (
        <div className="b2b-footer">
          <button type="button" className="vm-btn solid wide" onClick={() => { setModalError(''); setBidOpen(true); }}>
            Submit Bid
          </button>
        </div>
      )}

      {bidOpen && detail && (
        <B2BSubmitBidModal
          title={editing ? 'Edit Bid' : 'Submit Bid'}
          subtitle={item.specs}
          products={detail.products || []}
          initial={editing ? bid?.editInitial : undefined}
          initialNotes={editing ? bid?.notes || '' : ''}
          submitting={submitting}
          serverError={modalError}
          onClose={closeBid}
          onSubmit={handleBidSubmit}
        />
      )}

      {reporting && (
        <B2BReportModal
          targetType="requirement"
          title="Report Project"
          subtitle={subtitle}
          post={item}
          onClose={() => setReporting(false)}
        />
      )}

      {deleting && (
        <B2BDeleteModal
          post={item}
          title="Are you sure want to Delete Your Bid ?"
          text="Deleted Bid can't be restore, Take Your Decision Wisely."
          onClose={() => setDeleting(false)}
          onConfirm={handleDeleteBid}
        />
      )}

      {success && (
        <B2BSuccessScreen
          title="Bid Submitted Successfully"
          text="Your bid has been submitted successfully. Our team has recorded your proposal and notified the buyer."
          buttonLabel="Explore More Opportunities"
          onClick={onExplore}
        />
      )}
    </section>
  );
}
