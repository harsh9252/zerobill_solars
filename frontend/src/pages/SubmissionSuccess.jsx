import React, { useEffect } from 'react';
import '../styles/SubmissionSuccess.css';
import leafLogo from '../assets/leaf.png';

export default function SubmissionSuccess({ phoneNumber, onNext }) {
  useEffect(() => {
    // 2 second baad vendor dashboard par redirect
    const timer = setTimeout(() => {
      if (onNext) onNext();
    }, 2000);

    // Cleanup: agar user pehle hi page chhod de to timer cancel ho jaye
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleContactSupport = () => {
    console.log('Contact support clicked');
    // Add contact support logic here
  };

  return (
    <div className="success-container">
      {/* Left Side - Image */}
      <div className="success-left">
        <img 
          src="/login-images/1.jpg" 
          alt="Renewable Energy" 
          className="success-image"
        />
      </div>

      {/* Right Side - Success Message */}
      <div className="success-right">
        <div className="success-wrapper">
          {/* Logo Section */}
          <div className="success-logo-section">
            <div className="logo-rings">
              <div className="ring ring-1"></div>
              <div className="ring ring-2"></div>
              <div className="ring ring-3"></div>
              <img 
                src={leafLogo} 
                alt="ZeroBills Leaf" 
                className="success-logo"
              />
            </div>
            <h1 className="success-brand-name">
              ZERO <span className="brand-bills">BILLS</span>
            </h1>
            <p className="success-brand-tagline">Save Your Cash For a Better Future</p>
          </div>

          {/* Success Content */}
          <div className="success-content">
            {/* Checkmark Circle */}
            <div className="success-checkmark">
              <div className="checkmark-circle">
                <i className="fa-solid fa-check"></i>
              </div>
            </div>

            {/* Main Message */}
            <h2 className="success-title">Submitted Successfully!</h2>
            <p className="success-message">
              Your corporate documents and details are secure. Our compliance team will review your application shortly.
            </p>

            {/* Review Time Box */}
            <div className="review-time-box">
              <div className="review-time-label">EXPECTED REVIEW TIME</div>
              <div className="review-time-value">24-48 Hours</div>
              <div className="review-time-desc">
                You will receive SMS and email notifications the instant your review status updates.
              </div>
            </div>

            {/* Support Section */}
            <div className="support-section">
              <p className="support-text">Need Help? <a href="#" onClick={(e) => { e.preventDefault(); handleContactSupport(); }} className="contact-support-link">Contact Support</a></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}