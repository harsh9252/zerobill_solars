import React from 'react';
import '../styles/B2BDashboard.css';
import '../styles/B2BMyMarketplace.css';
import { BackIcon, DotsIcon } from './B2BIcons';
import B2BMoreMenu from './B2BMoreMenu';

/* Page header: back + title (+ subtitle) + 3-dot (menuItems ho to menu khulega) */
export default function B2BPageHead({ title, subtitle, onBack, menuItems, onMenuSelect }) {
  return (
    <div className="b2b-page-head">
      <button type="button" className="b2b-back" aria-label="Back" onClick={onBack}>
        <BackIcon />
      </button>
      <div className="b2b-page-headtext">
        <h2 className="b2b-page-title">{title}</h2>
        {subtitle && <p className="b2b-page-sub">{subtitle}</p>}
      </div>
      {menuItems ? (
        <B2BMoreMenu variant="page" items={menuItems} onSelect={onMenuSelect} />
      ) : (
        <button type="button" className="b2b-page-dots" aria-label="More options">
          <DotsIcon />
        </button>
      )}
    </div>
  );
}
