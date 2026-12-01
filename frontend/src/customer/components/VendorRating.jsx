import React from 'react';

/**
 * Reusable vendor rating component
 * Displays vendor rating, review count, and experience
 * Eliminates 4 repeated rating display instances
 * 
 * Props:
 * - rating: Rating number (e.g., 4.8)
 * - reviews: Number of reviews (e.g., 126)
 * - experience: Years of experience (e.g., 8)
 */
export const VendorRating = ({ rating, reviews, experience }) => {
  return (
    <div className="vendor-rating">
      <svg viewBox="0 0 24 24" fill="#FFA500" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
      </svg>
      <span>{rating} ({reviews})</span>
      <span className="separator">•</span>
      <span>{experience} yrs exp</span>
    </div>
  );
};

export default VendorRating;
