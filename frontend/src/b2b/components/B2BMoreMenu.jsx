import React, { useState, useRef, useEffect } from 'react';
import '../styles/B2BDashboard.css';
import { DotsIcon } from './B2BIcons';

/* 3-dot menu: items = [{ key, label, Icon }]
   variant: 'pill' (card ke andar) | 'page' (page header) */
export default function B2BMoreMenu({ items, onSelect, variant = 'pill' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div className="b2b-more-wrap" ref={ref}>
      <button
        type="button"
        className={variant === 'page' ? 'b2b-page-dots' : 'b2b-more'}
        aria-label="More options"
        onClick={() => setOpen((o) => !o)}
      >
        <DotsIcon />
      </button>
      {open && (
        <div className="b2b-more-menu">
          {items.map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setOpen(false);
                onSelect(key);
              }}
            >
              <span className="b2b-more-icon"><Icon /></span>
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
