import React from 'react';

/**
 * Reusable back button component
 * Eliminates repetitive back button JSX across multiple views
 * 
 * Props:
 * - onClick: Function to call when back button is clicked
 * - className: Optional custom CSS class
 */
export const BackButton = ({ onClick, className = '' }) => {
  return (
    <button 
      className={`back-btn ${className}`} 
      onClick={onClick}
      aria-label="Go back"
    >
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>
  );
};

export default BackButton;
