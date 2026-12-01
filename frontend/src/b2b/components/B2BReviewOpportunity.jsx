import React, { useState } from 'react';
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
import { reviewDetail, bidDetail } from './b2bOpportunityData';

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
}) {
  const d = reviewDetail;
  const [status, setStatus] = useState(item.status);
  const [saved, setSaved] = useState(false);
  const [bidOpen, setBidOpen] = useState(startWithBid && item.status === 'new');
  const [editing, setEditing] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [success, setSuccess] = useState(false);

  const isNew = status === 'new';
  const menuItems = menus[status] || menus.other;
  const subtitle = `${item.category} • ${item.city}`;

  const handleMenu = (key) => {
    if (key === 'report') setReporting(true);
    if (key === 'edit') { setEditing(true); setBidOpen(true); }
    if (key === 'delete') setDeleting(true);
    if (key === 'help') {
      // TODO: Help & Support page kholein
    }
  };

  const handleBidSubmit = ({ total }) => {
    setBidOpen(false);
    if (editing) {
      setEditing(false);
      // TODO: API - bid update
      return;
    }
    setStatus('pending');
    if (onBidSubmitted) onBidSubmitted(item, total);
    setSuccess(true);
  };

  const closeBid = () => {
    setBidOpen(false);
    setEditing(false);
  };

  const handleDeleteBid = () => {
    // TODO: API - bid delete karein (item.id)
    setDeleting(false);
    if (onBidDeleted) onBidDeleted(item);
    if (onBack) onBack();
  };

  const badge = badges[status];

  return (
    <section className="b2b-page">
      <B2BPageHead title="Review Opportunity" subtitle={subtitle} onBack={onBack} menuItems={menuItems} onMenuSelect={handleMenu} />

      <div className="b2b-body">
        {isNew ? (
          <>
            <PostedBy posted={d.postedBy} showSave saved={saved} onToggleSave={() => setSaved((s) => !s)} />
            <LocationCard location={d.location} />
            <RequirementCard items={d.requirement} />
            <DocumentsCard docs={d.docs} moreDocs={d.moreDocs} notes={d.notes} />
          </>
        ) : (
          <>
            <BiddingDetails
              amount={bidDetail.amount}
              level={bidDetail.level}
              badge={badge?.label}
              badgeCls={badge?.cls}
              chips={bidDetail.chips}
            />
            <BidRequirement lines={bidDetail.lines} />
            <RequiredDocsCard docs={bidDetail.requiredDocs} notes={bidDetail.notes} />

            <h3 className="b2b-more-info">MORE INFORMATION</h3>
            <PostedBy posted={d.postedBy} />
            <LocationCard location={d.location} />
            <DocumentsCard docs={d.docs} moreDocs={d.moreDocs} notes={d.notes} />
          </>
        )}
      </div>

      {isNew && (
        <div className="b2b-footer">
          <button type="button" className="vm-btn solid wide" onClick={() => setBidOpen(true)}>
            Submit Bid
          </button>
        </div>
      )}

      {bidOpen && (
        <B2BSubmitBidModal
          title={editing ? 'Edit Bid' : 'Submit Bid'}
          subtitle={item.specs}
          products={d.products}
          initial={editing ? bidDetail.editInitial : undefined}
          onClose={closeBid}
          onSubmit={handleBidSubmit}
        />
      )}

      {reporting && (
        <B2BReportModal
          title="Report Project"
          subtitle={`${item.category} 5kWp`}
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
          text="Your bid has been submitted successfully. Our admin team will review your bid and get back to you once the review is completed."
          buttonLabel="Explore More Opportunities"
          onClick={onExplore}
        />
      )}
    </section>
  );
}
