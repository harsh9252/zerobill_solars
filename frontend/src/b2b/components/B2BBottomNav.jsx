import React from 'react';
import '../../vendor/styles/VendorBottomNav.css';
import { HomeIcon, StoreIcon, FileIcon, ChatIcon, UserIcon } from './B2BIcons';

/* key = B2BDashboard ke activeSection ki value */
const TABS = [
  { key: 'dashboard', label: 'Dashboard', Icon: HomeIcon },
  { key: 'marketplace', label: 'My Market Place', Icon: StoreIcon },
  { key: 'projects', label: 'My Projects', Icon: FileIcon },
  { key: 'messages', label: 'Chat', Icon: ChatIcon },
  { key: 'account', label: 'My Account', Icon: UserIcon },
];

/* Mobile floating bottom nav (CSS se sirf <= 800px par dikhta hai) */
export default function B2BBottomNav({ activeKey = 'dashboard', onNavigate }) {
  return (
    <nav className="vbn" aria-label="Main navigation">
      {TABS.map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          className={`vbn-item ${activeKey === key ? 'active' : ''}`}
          aria-label={label}
          aria-current={activeKey === key ? 'page' : undefined}
          onClick={() => onNavigate && onNavigate(key)}
        >
          <Icon />
        </button>
      ))}
    </nav>
  );
}
