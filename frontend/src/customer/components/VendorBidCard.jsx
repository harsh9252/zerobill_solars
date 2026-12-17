import React, { useState, useEffect } from 'react';
import SpecPill from './SpecPill';
import FeatureItem from './FeatureItem';
import VendorRating from './VendorRating';
import VerifiedIcon from './VerifiedIcon';
import { fetchAuthorizedFileUrl } from '../../api/client';
import { getBidFileUrl } from '../../api/bids';
import { getUploadUrl } from '../../api/vendor';

export const VendorBidCard = ({
  vendor,
  onVendorSelect,
  onFinalize,
  onAskQuestion,
  onToggleShortlist,
  onRejectBid,
}) => {
  const [logoUrl, setLogoUrl] = useState('');
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    if (vendor.logoPath) {
      const url = getUploadUrl(vendor.logoPath);
      fetchAuthorizedFileUrl(url)
        .then(blobUrl => {
          setLogoUrl(blobUrl);
          setLogoError(false);
        })
        .catch(() => {
          setLogoError(true);
        });
    }
  }, [vendor.logoPath]);

  const handleCardClick = () => {
    const vendorData = {
      bidId: vendor.bidId,
      vendorId: vendor.vendorId,
      name: vendor.name,
      logo: vendor.logo,
      logoPath: vendor.logoPath,
      city: vendor.city,
      state: vendor.state,
      rating: vendor.rating,
      reviews: vendor.reviews,
      experience: vendor.experience,
      projects: vendor.projects || 0,
      panel: vendor.specs[0]?.value || '',
      inverter: vendor.specs[1]?.value || '',
      cable: vendor.specs[2]?.value || '',
      battery: vendor.specs[3]?.value || '',
      warranty: vendor.features[0]?.label || '',
      install: vendor.features[1]?.label || '',
      emi: vendor.features[2]?.label !== 'No EMI',
      price: vendor.price,
      shortlisted: vendor.shortlisted,
    };
    onVendorSelect?.(vendorData);
  };

  return (
    <div
      className="vendor-bid-card"
      onClick={handleCardClick}
      style={vendor.shortlisted ? { borderColor: '#007E3E', boxShadow: '0 4px 16px rgba(0, 126, 62, 0.12)' } : undefined}
    >
      {/* Vendor Header */}
      <div className="vendor-header">
        <div className="vendor-logo">
          {vendor.logoPath && logoUrl && !logoError ? (
            <img 
              src={logoUrl} 
              alt={vendor.name}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                borderRadius: '50%'
              }}
              onError={() => setLogoError(true)}
            />
          ) : (
            vendor.logo
          )}
        </div>
        <div className="vendor-info">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h3 className="vendor-name">{vendor.name}</h3>
            {vendor.shortlisted && (
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: '#E6F4EC',
                  color: '#007E3E',
                }}
              >
                SHORTLISTED
              </span>
            )}
          </div>
          <VendorRating
            rating={vendor.rating}
            reviews={vendor.reviews}
            experience={vendor.experience}
          />
        </div>
        <VerifiedIcon />
      </div>

      {/* Price Section */}
      <div className="bid-price-section">
        <h2 className="bid-price">{vendor.price}</h2>
        <p className="subsidy-text">{vendor.subsidy}</p>
      </div>

      {/* Specs Row */}
      <div className="specs-row">
        {vendor.specs.map((spec, index) => (
          <SpecPill key={index} label={spec.label} value={spec.value} />
        ))}
      </div>

      {/* Features Row */}
      <div className="features-row">
        {vendor.features.map((feature, index) => (
          <FeatureItem key={index} icon={feature.icon} label={feature.label} />
        ))}
      </div>

      {/* Bid Documents */}
      {vendor.documents?.length > 0 && (
        <div
          style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}
          onClick={(e) => e.stopPropagation()}
        >
          {vendor.documents.map((doc) => (
            <button
              key={doc.id}
              type="button"
              style={{
                padding: '4px 10px',
                fontSize: '11px',
                borderRadius: '6px',
                border: '1px solid #E5E7EB',
                background: '#F9FAFB',
                color: '#374151',
                cursor: 'pointer',
              }}
              onClick={async () => {
                try {
                  const blobUrl = await fetchAuthorizedFileUrl(getBidFileUrl(doc.filePath));
                  window.open(blobUrl, '_blank', 'noopener,noreferrer');
                } catch (err) {
                  alert(err.message || 'Unable to open document');
                }
              }}
            >
              📄 {doc.originalName || 'Proposal Doc'}
            </button>
          ))}
        </div>
      )}

      {/* Info Requests Q&A summary */}
      {vendor.infoRequests?.length > 0 && (
        <div
          style={{
            background: '#F9FAFB',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            padding: '8px 10px',
            marginBottom: '12px',
            fontSize: '12px',
            textAlign: 'left',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {vendor.infoRequests.slice(0, 2).map((ir) => (
            <div key={ir.id} style={{ marginBottom: '4px' }}>
              <div style={{ color: '#111827', fontWeight: 600 }}>Q: {ir.question}</div>
              <div style={{ color: ir.answer ? '#047857' : '#6B7280' }}>
                {ir.answer ? `A: ${ir.answer}` : 'Awaiting vendor reply...'}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Shortlist / Reject quick row */}
      {(onToggleShortlist || onRejectBid) && (
        <div
          style={{ display: 'flex', gap: '8px', marginBottom: '10px', justifyContent: 'flex-end' }}
          onClick={(e) => e.stopPropagation()}
        >
          {onToggleShortlist && (
            <button
              type="button"
              style={{
                padding: '5px 12px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '999px',
                border: '1px solid #007E3E',
                background: vendor.shortlisted ? '#007E3E' : '#fff',
                color: vendor.shortlisted ? '#fff' : '#007E3E',
                cursor: 'pointer',
              }}
              onClick={() => onToggleShortlist(vendor)}
            >
              {vendor.shortlisted ? '★ Shortlisted' : '☆ Shortlist'}
            </button>
          )}
          {onRejectBid && (
            <button
              type="button"
              style={{
                padding: '5px 12px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '999px',
                border: '1px solid #FCA5A5',
                background: '#FEF2F2',
                color: '#B91C1C',
                cursor: 'pointer',
              }}
              onClick={() => onRejectBid(vendor)}
            >
              Reject Bid
            </button>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="bid-actions">
        <button
          type="button"
          className="ask-question-btn"
          onClick={(e) => {
            e.stopPropagation();
            if (onAskQuestion) onAskQuestion(vendor);
          }}
        >
          Ask a question
        </button>
        <button
          type="button"
          className="finalize-btn"
          onClick={(e) => {
            e.stopPropagation();
            onFinalize?.(vendor);
          }}
        >
          Finalize Vendor
        </button>
      </div>
    </div>
  );
};

export default VendorBidCard;
