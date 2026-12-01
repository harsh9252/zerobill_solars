import React from 'react'
import '../assets/css/Platform.css'

export default function Platform() {
  return (
    <section className="platform">
      <div className="platform-container">
        <div className="platform-tags">
          <span className="platform-tag">Manufacturer</span>
          <span className="platform-tag">Dealer</span>
          <span className="platform-tag">Distributor</span>
        </div>
        
        <h2 className="platform-title">
          More Projects. More<br />
          Opportunities. <span className="title-green">One Platform.</span>
        </h2>
        
        <p className="platform-description">
          Get Discovered By Customers Actively Looking For Solar, Wind, And Battery Solutions.<br />
          Bid Transparently, Win Projects, And Manage Everything From One Place.
        </p>

        <div className="platform-buttons">
          <button className="btn-start">Start Earning With Zero Bills</button>
          <button className="btn-learn">
            Learn More 
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>
    </section>
  )
}
