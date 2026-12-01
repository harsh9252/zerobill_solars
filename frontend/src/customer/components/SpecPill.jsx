import React from 'react';

/**
 * Reusable specification pill component
 * Used in vendor bid cards to display component specs (Panel, Inverter, Cable)
 * Eliminates 12 repeated spec-pill JSX instances
 * 
 * Props:
 * - label: Label text (e.g., "Panel:", "Inverter:")
 * - value: Value text (e.g., "Adani 545W", "Growatt")
 */
export const SpecPill = ({ label, value }) => {
  return (
    <div className="spec-pill">
      <span className="spec-label">{label}</span>
      <span className="spec-value">{value}</span>
    </div>
  );
};

export default SpecPill;
