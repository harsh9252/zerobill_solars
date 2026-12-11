import React from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import { AuthImage } from '../../components/AuthImage.jsx';
import { downloadAuthorizedFile } from '../../api/client.js';
import { getUploadUrl } from '../../api/vendor.js';
import { BookmarkIcon, BoltIcon, PinIcon, DocIcon, TrophyIcon, StarIcon } from './B2BIcons';
import { ItemChips } from './B2BParts';

export function Section({ label, children }) {
  return (
    <section className="b2b-section">
      {label && <p className="b2b-section-label">{label}</p>}
      {children}
    </section>
  );
}

export function PostedBy({ posted, showSave = false, saved, onToggleSave }) {
  const name = posted?.name || 'Vendor';
  return (
    <Section label="POSTED BY">
      <div className="b2b-row">
        {posted?.avatar ? (
          <AuthImage className="b2b-person" src={getUploadUrl(posted.avatar)} alt={name} />
        ) : (
          <span className="b2b-person">{name.charAt(0)}</span>
        )}
        <div className="b2b-row-text">
          <b>{name}</b>
          <small>Member Since {posted?.since || new Date().getFullYear()}</small>
        </div>
        {showSave && (
          <button
            type="button"
            className={`vm-bookmark big ring ${saved ? 'saved' : ''}`}
            aria-label="Save"
            onClick={onToggleSave}
          >
            <BookmarkIcon filled={saved} />
          </button>
        )}
      </div>
    </Section>
  );
}

export function LocationCard({ location }) {
  return (
    <Section label="LOCATION">
      <div className="b2b-row">
        <span className="b2b-icon-box"><PinIcon /></span>
        <div className="b2b-row-text">
          <b>{location?.title || 'India'}</b>
          <small>{location?.region || ''}</small>
        </div>
      </div>
    </Section>
  );
}

export function RequirementCard({ items = [] }) {
  return (
    <Section label="REQUIREMENT">
      {items.map((r, i) => (
        <React.Fragment key={`${r.title}-${i}`}>
          {i > 0 && <div className="b2b-sep" />}
          <div className="b2b-row">
            <span className="b2b-icon-box"><BoltIcon /></span>
            <div className="b2b-row-text">
              <b>{r.title}</b>
              <small>{r.sub}</small>
            </div>
          </div>
        </React.Fragment>
      ))}
    </Section>
  );
}

function Notes({ text }) {
  return (
    <div className="b2b-notes">
      <span className="b2b-icon-box sm"><DocIcon /></span>
      <div className="b2b-row-text">
        <b>Additional notes</b>
        <small>{text || 'No additional notes provided'}</small>
      </div>
    </div>
  );
}

function DocTiles({ docs = [], moreDocs = 0 }) {
  if (!docs.length && !moreDocs) {
    return <small className="b2b-pf-empty">No documents attached</small>;
  }
  return (
    <div className="b2b-docs">
      {docs.slice(0, 3).map((src, i) => {
        if (!src) return <span key={i} className="b2b-doc" />;
        const url = getUploadUrl(src);
        const isPdf = String(src).toLowerCase().includes('.pdf');
        const docFallback = (
          <button
            type="button"
            className="b2b-doc more"
            title="Download document"
            onClick={() => downloadAuthorizedFile(url, String(src).split('/').pop() || 'document')}
          >
            <span className="b2b-doc-more-icon"><DocIcon /></span>
            Document {i + 1}
          </button>
        );
        return isPdf ? (
          <React.Fragment key={i}>{docFallback}</React.Fragment>
        ) : (
          <AuthImage key={i} className="b2b-doc" src={url} alt={`Document ${i + 1}`} fallback={docFallback} />
        );
      })}
      {moreDocs > 0 && (
        <span className="b2b-doc more">
          <span className="b2b-doc-more-icon"><DocIcon /></span>
          +{moreDocs} More
        </span>
      )}
    </div>
  );
}

export function DocumentsCard({ docs = [], moreDocs = 0, notes = '' }) {
  return (
    <Section label="DOCUMENTS">
      <DocTiles docs={docs} moreDocs={moreDocs} />
      <div className="b2b-sep" />
      <Notes text={notes} />
    </Section>
  );
}

export function RequiredDocsCard({ docs = [], notes = '' }) {
  return (
    <Section label="REQUIRED DOCUMENTS">
      <DocTiles docs={docs} />
      <div className="b2b-sep" />
      <Notes text={notes} />
    </Section>
  );
}

/* Bid ka amount + status badge + level + chips */
export function BiddingDetails({ amount, level, badge, badgeCls, chips, children }) {
  return (
    <Section>
      <div className="b2b-bid-top">
        <p className="b2b-section-label">BIDDING DETAILS</p>
        {badge && <span className={`b2b-badge ${badgeCls}`}>{badge}</span>}
      </div>
      <div className="b2b-bid-price-row">
        <p className="b2b-amount">{amount}</p>
        {level && (
          <span className="b2b-level">
            <TrophyIcon /> LEVEL {level}
          </span>
        )}
      </div>
      {chips && chips.length > 0 && <ItemChips items={chips} />}
      {children}
    </Section>
  );
}

export function BidRequirement({ lines = [] }) {
  return (
    <Section label="REQUIREMENT">
      {lines.map((l, i) => (
        <React.Fragment key={`${l.name}-${i}`}>
          {i > 0 && <div className="b2b-sep" />}
          <div className="b2b-req">
            <div className="b2b-row top">
              <span className="b2b-icon-box"><BoltIcon /></span>
              <div className="b2b-row-text">
                <b>{l.name}</b>
                <small>{l.qty}</small>
              </div>
              <span className="b2b-req-total">Total {l.total}</span>
            </div>
            <div className="b2b-pchips">
              <span className="b2b-pchip">Brand: <b>{l.brand}</b></span>
              <span className="b2b-pchip">Price Per Unit: <b>{l.unit}</b></span>
            </div>
          </div>
        </React.Fragment>
      ))}
    </Section>
  );
}

export function VendorDetails({ vendor, withContact = true, label = 'VENDOR DETAILS' }) {
  return (
    <Section label={label}>
      <div className="b2b-row">
        <span className="b2b-avatar-sq">{vendor?.initials || 'ZB'}</span>
        <div className="b2b-row-text">
          <b>{vendor?.vendor || 'Vendor'}</b>
          <small className="b2b-rating">
            <span className="b2b-star"><StarIcon /></span>
            {Number(vendor?.rating || 0).toFixed(1)} ({vendor?.reviews || 0}) • {vendor?.city || 'India'}
          </small>
        </div>
      </div>
      {withContact && vendor?.contact && (
        <>
          <div className="b2b-sep" />
          <div className="b2b-row-text">
            <small>Contact Number</small>
            <b>{vendor.contact}</b>
          </div>
        </>
      )}
    </Section>
  );
}
