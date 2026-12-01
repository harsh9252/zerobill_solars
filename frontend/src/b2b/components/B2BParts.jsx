import React from 'react';
import { BoxIcon, SunIcon } from './B2BIcons';

/* Avatars + "+4 bids" pill. suffix: " received" (My Requests) */
export function BidsInfo({ bidders, bids, suffix = '' }) {
  return (
    <div className="vm-bids">
      <span className="vm-avatars">
        {bidders.slice(0, 2).map((b) =>
          b.avatar ? (
            <img key={b.name} className="vm-avatar" src={b.avatar} alt={b.name} />
          ) : (
            <span key={b.name} className="vm-avatar">{b.name.charAt(0)}</span>
          )
        )}
      </span>
      <span className="vm-bids-pill">+{bids} bids{suffix}</span>
    </div>
  );
}

/* Item chips: pehle 2 dikhao, baaki "+N more" */
export function ItemChips({ items }) {
  const shown = items.slice(0, 2);
  const extra = items.length - shown.length;
  return (
    <div className="b2b-chips">
      {shown.map((label, i) => (
        <span key={label} className="b2b-chip">
          <span className="b2b-chip-icon">{i === 0 ? <BoxIcon /> : <SunIcon />}</span>
          {label}
        </span>
      ))}
      {extra > 0 && <span className="b2b-chip more">+{extra} more</span>}
    </div>
  );
}
