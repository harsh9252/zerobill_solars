import React from 'react'
import '../assets/css/HowItWorks.css'
import logo from '../assets/images/logo-2.png'

export default function HowItWorks() {
  return (
    <section className="how-it-works" id="how-it-works">
      <div className="how-it-works-container">
        <div className="how-header">
          <div className="how-badge">
            <img src={logo} alt="ZeroBills Logo" className="badge-icon" />
            <span>How It Works</span>
          </div>
          <h2 className="how-title">
            From Energy Needs To<br />
            Execution, <span className="title-green">Made Simple.</span>
          </h2>
          <p className="how-subtitle">
            Post Your Requirement, Compare Live Bids From Verified Vendors, Choose The Right Offer, And<br />
            Move Forward With Secure, Milestone-Based Payments — All In One Transparent Marketplace.
          </p>
        </div>

        <div className="how-step">
          <div className="step-content">
            <div className="step-number">01 — Post your requirement</div>
            <h3 className="step-title">Tell us what you need</h3>
            <p className="step-description">
              Share Your Energy Requirement, Location, Capacity, And Project Details. 
              Not Sure About Your Usage? Upload Your Recent Electricity Bills And We'll Help Estimate It.
            </p>
            <ul className="step-features">
              <li>
                <svg className="check-icon" width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17l-5-5" stroke="#0dab3a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>Reviewed & Confirmed Before Going Live</span>
              </li>
              <li>
                <svg className="check-icon" width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17l-5-5" stroke="#0dab3a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>Upload Bills Or Enter Requirements Manually</span>
              </li>
            </ul>
          </div>

          <div className="step-visual">
            <img src="/works-images/2.jpg" alt="Background" className="bg-image" />
            <img src="/works-images/1.png" alt="Mobile screens" className="phones-image" />
          </div>
        </div>

        <div className="how-step how-step-reverse">
          <div className="step-visual">
            <img src="/works-images/2.jpg" alt="Background" className="bg-image" />
            <img src="/works-images/3.png" alt="Mobile screens" className="phones-image" />
          </div>

          <div className="step-content">
            <div className="step-number">02 — Watch vendors bid live</div>
            <h3 className="step-title">Compare real bids, live</h3>
            <p className="step-description">
              Verified Vendors Compete Openly On Your Requirement. 
              Compare Pricing, Equipment Brands, Warranties, Experience, And Timelines — All In One Place.
            </p>
            <ul className="step-features">
              <li>
                <svg className="check-icon" width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17l-5-5" stroke="#0dab3a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>Reviewed & Confirmed Before Going Live</span>
              </li>
              <li>
                <svg className="check-icon" width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17l-5-5" stroke="#0dab3a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>Upload Bills Or Enter Requirements Manually</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="how-step">
          <div className="step-content">
            <div className="step-number">03 — Choose & secure your project</div>
            <h3 className="step-title">Select your best-fit vendor</h3>
            <p className="step-description">
              Review Every Detail, Choose The Offer That Works For You, And Get Your Project Secured Through Milestone-Based Payments And ZBE Escrow.
            </p>
            <ul className="step-features">
              <li>
                <svg className="check-icon" width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17l-5-5" stroke="#0dab3a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>Compare Every Offer Side By Side</span>
              </li>
              <li>
                <svg className="check-icon" width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17l-5-5" stroke="#0dab3a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>Payments Protected Through ZBE Escrow</span>
              </li>
            </ul>
          </div>

          <div className="step-visual">
            <img src="/works-images/2.jpg" alt="Background" className="bg-image" />
            <img src="/works-images/4.png" alt="Mobile screens" className="phones-image phones-image-right" />
          </div>
        </div>

        <div className="how-step how-step-reverse">
          <div className="step-visual">
            <img src="/works-images/2.jpg" alt="Background" className="bg-image" />
            <img src="/works-images/5.png" alt="Mobile screens" className="phones-image phones-image-top" />
          </div>

          <div className="step-content">
            <div className="step-number">04 — Approve the final handover</div>
            <h3 className="step-title">You stay in control till the end</h3>
            <p className="step-description">
              Once The Project Is Completed And Everything Is Reviewed, Approve The Final Handover With OTP. Your Project Then Moves Into Its Warranty And Support Period.
            </p>
            <ul className="step-features">
              <li>
                <svg className="check-icon" width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17l-5-5" stroke="#0dab3a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>Review The Project Before Final Approval</span>
              </li>
              <li>
                <svg className="check-icon" width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17l-5-5" stroke="#0dab3a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>OTP-Based Handover Keeps You In Control</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
