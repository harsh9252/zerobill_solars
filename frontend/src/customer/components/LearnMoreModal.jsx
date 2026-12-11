import React, { useState, useEffect } from 'react';
import { getLearnMore } from '../../api/public.js';
import '../styles/LearnMoreModal.css';

/**
 * Modal for displaying Learn More content
 * Fetches on-grid, off-grid, or hybrid solar information from API
 * 
 * Props:
 * - isOpen: boolean - show/hide modal
 * - onClose: function - close modal
 * - systemType: string - 'on_grid', 'off_grid', or 'hybrid'
 */
export default function LearnMoreModal({ isOpen, onClose, systemType = 'on_grid' }) {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isOpen) return;

    const loadContent = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getLearnMore(systemType);
        if (data) {
          setContent(data);
        } else {
          setError('Content not found');
        }
      } catch (err) {
        console.error(`Error loading learn more content (${systemType}):`, err);
        setError('Failed to load content');
      } finally {
        setLoading(false);
      }
    };

    loadContent();
  }, [isOpen, systemType]);

  if (!isOpen) return null;

  const title = {
    on_grid: 'On-Grid Solar Systems',
    off_grid: 'Off-Grid Solar Systems',
    hybrid: 'Hybrid Solar Systems'
  }[systemType] || 'Solar Information';

  return (
    <div className="learn-more-overlay">
      <div className="learn-more-modal">
        {/* Header */}
        <div className="lm-header">
          <h2 className="lm-title">{title}</h2>
          <button className="lm-close" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="lm-content">
          {loading && (
            <p className="lm-loading">Loading content...</p>
          )}
          
          {error && (
            <p className="lm-error">{error}</p>
          )}
          
          {content && !loading && (
            <div className="lm-body">
              {content.body.split('\n\n').filter(p => p.trim()).map((paragraph, idx) => (
                <p key={idx} className="lm-paragraph">{paragraph}</p>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="lm-footer">
          <button className="lm-btn-close" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
