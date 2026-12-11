import React from 'react';
import { AuthImage } from '../../components/AuthImage.jsx';
import { getUploadUrl } from '../../api/vendor.js';
import { BoxIcon, SunIcon } from './B2BIcons';

/* Avatars + "+4 bids" pill. suffix: " received" (My Requests) */
export function BidsInfo({ bidders = [], bids = 0, suffix = '' }) {
  const display = (bidders && bidders.length ? bidders : [{ name: 'Z', avatar: '' }]).slice(0, 2);
  return (
    <div className="vm-bids">
      <span className="vm-avatars">
        {display.map((b, idx) =>
          b.avatar ? (
            <AuthImage key={`${b.name}-${idx}`} className="vm-avatar" src={getUploadUrl(b.avatar)} alt={b.name} />
          ) : (
            <span key={`${b.name}-${idx}`} className="vm-avatar">{(b.name || 'V').charAt(0)}</span>
          )
        )}
      </span>
      <span className="vm-bids-pill">+{bids} bids{suffix}</span>
    </div>
  );
}

/* Item chips: pehle 2 dikhao, baaki "+N more" */
export function ItemChips({ items = [] }) {
  const shown = items.slice(0, 2);
  const extra = items.length - shown.length;
  return (
    <div className="b2b-chips">
      {shown.map((label, i) => (
        <span key={`${label}-${i}`} className="b2b-chip">
          <span className="b2b-chip-icon">{i === 0 ? <BoxIcon /> : <SunIcon />}</span>
          {label}
        </span>
      ))}
      {extra > 0 && <span className="b2b-chip more">+{extra} more</span>}
    </div>
  );
}
