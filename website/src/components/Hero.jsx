import React from 'react'
import '../assets/css/Hero.css'

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero-container">
        <div className="hero-content">
          <div className="hero-tag">
            <span>SOLAR • Wind • Battery Storage</span>
          </div>

          <h1 className="hero-title">
            <div>The World's First Transparent</div>
            <div className="highlight">AI Live-Bidding Marketplace</div>
            <div>For Renewable Energy + B2B</div>
          </h1>

          <p className="hero-description">
            Post Your Energy Requirement Once. Verified Vendors Compete In The Open — You Compare Real Prices, Real Brands And Real Timelines, Then Pay Milestone-By-Milestone Through ZBE Escrow.
          </p>

          <div className="hero-buttons">
            <button className="btn-primary">Post Requirements For Free</button>
            <button className="btn-secondary">Learn More ›</button>
          </div>

          <div className="stats-preview">
            <div className="stat-item">
              <span className="stat-number">
                <span className="stat-value">100</span>
                <span className="stat-symbol">%</span>
              </span>
              <span className="stat-label">Transparent Bidding</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">
                <span className="stat-value">500</span>
                <span className="stat-symbol">+</span>
              </span>
              <span className="stat-label">Projects Listed</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">
                <span className="stat-value">80</span>
                <span className="stat-symbol">+</span>
              </span>
              <span className="stat-label">Verified Vendors</span>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="concentric-circles">
            <div className="circle circle-1"></div>
            <div className="circle circle-2"></div>
            <div className="circle circle-3"></div>
            <div className="circle circle-4"></div>
            <div className="plug-icon-container">
              {/* Logo removed */}
            </div>
            <img src="/leaf.png" alt="Leaf decoration" className="leaf-decoration" />
          </div>
        </div>
      </div>
    </section>
  )
}
