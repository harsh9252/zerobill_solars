import React from 'react'
import '../assets/css/WhyZeroBills.css'
import logo from '../assets/images/logo-2.png'

export default function WhyZeroBills() {
  return (
    <section className="why-zero-bills" id="why-zero-bills">
      <div className="why-container">
        <div className="why-badge">
          <img src={logo} alt="ZeroBills Logo" className="badge-icon" />
          <span>Why Zero Bill Energy</span>
        </div>
        
        <h2 className="why-title">
          No Guesswork. No Hidden Bids.<br />
          Just Better Energy.
        </h2>
        
        <p className="why-subtitle">
          From The First Bid To Final Handover, Zero Bills Gives You Visibility, Choice, And Control Over Every Part Of Your Renewable Energy Project.
        </p>

        <div className="why-features">
          <div className="feature-card feature-transparent">
            <div className="feature-visual">
              <img src="/whyZeroBill-images/1.png" alt="Transparent by Default" className="feature-image" />
            </div>
            <div className="feature-content">
              <h3 className="feature-title">Transparent by Default</h3>
              <p className="feature-description">
                See real bids, pricing, equipment, warranties, and timelines without hidden competition or pay-to-rank.
              </p>
            </div>
          </div>

          <div className="feature-card feature-competition">
            <div className="feature-visual">
              <img src="/whyZeroBill-images/2.png" alt="Real Vendor Competition" className="feature-image" />
            </div>
            <div className="feature-content">
              <h3 className="feature-title">Real Vendor Competition</h3>
              <p className="feature-description">
                Verified vendors compete for your project, helping you find the right solution at a competitive price.
              </p>
            </div>
          </div>

          <div className="feature-card feature-secure">
            <div className="feature-visual">
              <img src="/whyZeroBill-images/1.png" alt="Secure Every Milestone" className="feature-image" />
            </div>
            <div className="feature-content">
              <h3 className="feature-title">Secure Every Milestone</h3>
              <p className="feature-description">
                Your payments stay protected through escrow and are released only as agreed project milestones are completed.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
