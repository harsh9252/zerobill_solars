import React from 'react';
import Spinner from '../../components/Spinner.jsx';

export default function VendorEmptyState({ title, description, loading = false }) {
  if (loading) {
    return <Spinner label="Loading..." />;
  }
  return (
    <div className="vm-empty-state">
      <div className="vm-empty-state__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <h3 className="vm-empty-state__title">{loading ? 'Loading...' : title}</h3>
      {description && !loading && (
        <p className="vm-empty-state__desc">{description}</p>
      )}
    </div>
  );
}
