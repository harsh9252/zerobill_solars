import React, { useState, useEffect } from 'react';
import { dismissBanner } from '../../api/public.js';
import '../styles/BannerCard.css';

/**
 * Reusable banner card component
 * Displays dismissible/non-dismissible banners with optional images
 * 
 * Props:
 * - banner: Object { id, title, body, image_path, link_url, is_dismissible, ... }
 * - onDismiss: Optional callback when banner is dismissed
 * - compact: Optional boolean - use compact styling (smaller)
 */
export default function BannerCard({ banner, onDismiss, compact = false }) {
  const [isDismissed, setIsDismissed] = useState(false);

  if (!banner || isDismissed) {
    return null;
  }

  const handleDismiss = () => {
    if (banner.is_dismissible) {
      dismissBanner(banner.id);
      setIsDismissed(true);
      onDismiss?.(banner.id);
    }
  };

  return (
    <div className={`banner-card ${compact ? 'compact' : ''}`}>
      {banner.image_path && (
        <div className="banner-image">
          <img src={banner.image_path} alt={banner.title} />
        </div>
      )}
      
      <div className="banner-content">
        {banner.title && <h3 className="banner-title">{banner.title}</h3>}
        {banner.body && <p className="banner-body">{banner.body}</p>}
        
        {banner.link_url && (
          <a href={banner.link_url} target="_blank" rel="noopener noreferrer" className="banner-link">
            Learn More →
          </a>
        )}
      </div>

      {banner.is_dismissible && (
        <button 
          className="banner-dismiss-btn" 
          onClick={handleDismiss}
          title="Dismiss this banner"
        >
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
    </div>
  );
}
