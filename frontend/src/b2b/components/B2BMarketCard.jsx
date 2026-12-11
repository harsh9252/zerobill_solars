import React, { useState, useRef, useEffect } from 'react';
import '../../vendor/styles/VendorMain.css';
import '../styles/B2BDashboard.css';
import { AuthImage } from '../../components/AuthImage.jsx';
import { getUploadUrl } from '../../api/vendor.js';
import {
  BoxIcon, SunIcon, DotsIcon, WantedIcon, AvailableIcon,
  ShieldIcon, EditIcon, TrashIcon,
} from './B2BIcons';

const typeMeta = {
  wanted: { label: 'Wanted', cls: 'wanted', Icon: WantedIcon },
  available: { label: 'Available', cls: 'available', Icon: AvailableIcon },
};

/* 3-dot menu: items = [{ key, label, Icon }] */
function MoreMenu({ items, onSelect }) {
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
      <button type="button" className="b2b-more" aria-label="More options" onClick={() => setOpen((o) => !o)}>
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

const otherMenu = [{ key: 'report', label: 'Report Project', Icon: ShieldIcon }];
const mineMenu = [
  { key: 'edit', label: 'Edit Post', Icon: EditIcon },
  { key: 'delete', label: 'Delete Post', Icon: TrashIcon },
];

/* mine = true: apni post (Edit / Delete), warna Report */
export default function B2BMarketCard({ post, mine = false, onOpen, onReport, onEdit, onDelete }) {
  const meta = typeMeta[post.type] || typeMeta.available;
  const TypeIcon = meta.Icon;
  const isMine = mine || post.mine;

  const handleSelect = (key) => {
    if (key === 'report' && onReport) onReport(post);
    if (key === 'edit' && onEdit) onEdit(post);
    if (key === 'delete' && onDelete) onDelete(post);
  };

  return (
    <article className="vm-card">
      <div className="vm-card-top">
        <span className={`b2b-type ${meta.cls}`}>
          <span className="b2b-type-icon"><TypeIcon /></span>
          {meta.label}
        </span>
        <span className="vm-spacer" />
        <MoreMenu items={isMine ? mineMenu : otherMenu} onSelect={handleSelect} />
      </div>

      {/* Poster */}
      <div className="b2b-poster">
        {post.avatar ? (
          <AuthImage className="b2b-poster-avatar" src={getUploadUrl(post.avatar)} alt={post.posterName || ''} />
        ) : (
          <span className="b2b-poster-avatar"><SunIcon /></span>
        )}
        <div className="b2b-poster-text">
          <button type="button" className="b2b-poster-title" onClick={() => onOpen && onOpen(post)}>
            {post.title}
          </button>
          <p className="vm-card-meta">{post.time} • {post.city}</p>
        </div>
      </div>

      {/* Grey chips */}
      <div className="b2b-chips">
        {(post.chips || []).map((label, i) => (
          <span key={`${label}-${i}`} className="b2b-chip grey">
            <span className="b2b-chip-icon">{i === 0 ? <BoxIcon /> : <SunIcon />}</span>
            <span className="b2b-chip-label">{label}</span>
          </span>
        ))}
      </div>

      <p className="b2b-desc">{post.desc}</p>

      {post.image ? (
        <AuthImage className="b2b-photo" src={getUploadUrl(post.image)} alt={post.title} />
      ) : (
        <div className="b2b-photo placeholder" />
      )}
    </article>
  );
}
