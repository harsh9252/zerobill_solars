import React from 'react';
import SpecPill from './SpecPill';
import FeatureItem from './FeatureItem';
import VendorRating from './VendorRating';
import VerifiedIcon from './VerifiedIcon';

/**
 * Reusable vendor bid card component
 * Displays vendor information, pricing, specs, and features
 * Eliminates 4 repeated vendor card blocks (~280 lines total)
 * 
 * Props:
 * - vendor: Object with structure:
 *   {
 *     name: string,
 *     logo: string (initials like 'SG'),
 *     rating: number (4.8),
 *     reviews: number (126),
 *     experience: number (8),
 *     price: string ('₹2.72 L'),
 *     subsidy: string ('~₹78k subsidy est.'),
 *     specs: Array of { label, value } (e.g., [{ label: 'Panel:', value: 'Adani 545W' }]),
 *     features: Array of { icon: SVG JSX, label: string }
 *   }
 * - onVendorSelect: Function - called when card is clicked
 * - onFinalize: Function - called when "Finalize Vendor" button is clicked
 */
export const VendorBidCard = ({ vendor, onVendorSelect, onFinalize }) => {
  const handleCardClick = () => {
    const vendorData = {
      name: vendor.name,
      logo: vendor.logo,
      rating: vendor.rating,
      reviews: vendor.reviews,
      experience: vendor.experience,
      projects: vendor.projects || 0,
      panel: vendor.specs[0]?.value || '',
      inverter: vendor.specs[1]?.value || '',
      cable: vendor.specs[2]?.value || '',
      warranty: vendor.features[0]?.label || '',
      install: vendor.features[1]?.label || '',
      emi: vendor.features[2]?.label !== 'No EMI',
      price: vendor.price
    };
    onVendorSelect?.(vendorData);
  };

  return (
    <div className="vendor-bid-card" onClick={handleCardClick}>
      {/* Vendor Header */}
      <div className="vendor-header">
        <div className="vendor-logo">{vendor.logo}</div>
        <div className="vendor-info">
          <h3 className="vendor-name">{vendor.name}</h3>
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

      {/* Actions */}
      <div className="bid-actions">
        <button className="ask-question-btn">Ask a question</button>
        <button 
          className="finalize-btn" 
          onClick={(e) => {
            e.stopPropagation();
            onFinalize?.();
          }}
        >
          Finalize Vendor
        </button>
      </div>
    </div>
  );
};

export default VendorBidCard;
