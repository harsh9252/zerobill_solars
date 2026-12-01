import React from 'react';

/**
 * Reusable verified document icon component
 * Displays verified badge in vendor cards
 * Eliminates 4 repeated verified icon instances
 */
export const VerifiedIcon = () => {
  return (
    <div className="verified-icon">
      <svg viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-8-6z"/>
        <polyline points="14 2 14 8 20 8" fill="none" stroke="white" strokeWidth="1"/>
        <line x1="9" y1="13" x2="15" y2="13" stroke="white" strokeWidth="2"/>
        <line x1="9" y1="17" x2="15" y2="17" stroke="white" strokeWidth="2"/>
      </svg>
    </div>
  );
};

export default VerifiedIcon;
