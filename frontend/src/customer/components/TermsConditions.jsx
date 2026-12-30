import React, { useState, useEffect } from 'react';
import { getPage } from '../../api/public.js';
import Spinner from '../../components/Spinner.jsx';
import '../styles/TermsConditions.css';
import '../styles/Responsive.css'; 
import '../styles/CustomerTheme.css';

export default function TermsConditions({ onBack, slug = 'terms' }) {
  const [pageContent, setPageContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadPage = async () => {
      try {
        setLoading(true);
        const data = await getPage(slug);
        if (data) {
          setPageContent(data);
        } else {
          setError('Failed to load page content');
        }
      } catch (err) {
        setError('Error loading page');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    
    loadPage();
  }, [slug]);

  const title = pageContent?.title || 'Terms & Conditions';
  const body = pageContent?.body || '';
  
  // Split body by double newlines into paragraphs, or use as single paragraph
  const paragraphs = body.split('\n\n').filter(p => p.trim());

  return (
    <div className="terms-container">
      {/* Header */}
      <div className="terms-header">
        <button className="terms-back-btn" onClick={onBack} type="button">
          <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="terms-title">{title}</h1>
      </div>

      {/* Content */}
      <div className="terms-content">
        {loading && <Spinner label="Loading..." />}
        {error && <p className="terms-error">{error}</p>}
        {!loading && pageContent && (
          paragraphs.length > 0 ? (
            paragraphs.map((text, index) => (
              <p key={index} className="terms-paragraph">{text}</p>
            ))
          ) : (
            <p className="terms-paragraph">{body}</p>
          )
        )}
      </div>
    </div>
  );
}