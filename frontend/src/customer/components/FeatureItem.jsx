import React from 'react';

/**
 * Reusable feature item component
 * Used in vendor bid cards to display features (warranty, installation time, EMI)
 * Eliminates 12 repeated feature-item JSX instances
 * 
 * Props:
 * - icon: SVG JSX or icon component
 * - label: Label text (e.g., "25yr warranty", "3 week install")
 */
export const FeatureItem = ({ icon, label }) => {
  return (
    <div className="feature-item">
      {icon}
      <span>{label}</span>
    </div>
  );
};

export default FeatureItem;
