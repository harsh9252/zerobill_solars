import React from 'react';
import leafLogo from '../assets/leaf.png';

/**
 * Shared ZeroBills concentric-ring brand header for auth and onboarding pages.
 */
export default function BrandLogo({ prefix }) {
  return (
    <div className={`${prefix}-logo-section`}>
      <div className="logo-rings">
        <div className="ring ring-1"></div>
        <div className="ring ring-2"></div>
        <div className="ring ring-3"></div>
        <div className="ring ring-4"></div>
        <div className="ring ring-core"></div>
        <img
          src={leafLogo}
          alt="ZeroBills Leaf"
          className={`${prefix}-logo`}
        />
      </div>
      <h1 className={`${prefix}-brand-name`}>
        ZERO <span className="brand-bills">BILLS</span>
      </h1>
      <p className={`${prefix}-brand-tagline`}>Save Your Cash For a Better Future</p>
    </div>
  );
}
