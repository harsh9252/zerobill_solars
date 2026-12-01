import React from 'react'
import '../assets/css/GovernmentScheme.css'

export default function GovernmentScheme() {
  return (
    <section className="government-scheme">
      <div className="scheme-container">
        <div className="scheme-content">
          <div className="scheme-badge">GOVERNMENT SCHEME</div>
          
          <h2 className="scheme-title">
            Make Solar More Affordable With<br />
            Government Subsidies.
          </h2>
          
          <p className="scheme-description">
            The PM-Surya Ghar: Muft Bijli Yojana Provides Central Financial Assistance To Eligible Residential 
            Consumers Installing Rooftop Solar, With Support Of Up To ₹78,000.
          </p>

          <button className="btn-check-eligibility">
            Check Your Subsidy Eligibility
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>

        <div className="scheme-subsidy">
          <div className="subsidy-label">
            For Eligible Residential Rooftop<br />
            Solar Systems.
          </div>
          <div className="subsidy-amount">₹78K</div>
        </div>
      </div>
    </section>
  )
}
