import React from 'react';
import BackButton from './BackButton';
import ProjectMenuDropdown from './ProjectMenuDropdown';

/**
 * Reusable dashboard section header component
 * Used for detail views, bid views, etc.
 * Consolidates back button, title, and menu dropdown
 * Eliminates 6+ repeated header instances
 * 
 * Props:
 * - title: Header title (e.g., "Project Details")
 * - subtitle: Header subtitle (e.g., "Rooftop Solar • ID: ZBE-98201")
 * - onBack: Function - called when back button is clicked
 * - menuOpen: Boolean - whether menu dropdown is open
 * - setMenuOpen: Function - to toggle menu
 * - menuRef: Ref object - for click-outside detection
 * - menuItems: Array of menu items (see ProjectMenuDropdown)
 * - showMenu: Boolean - whether to show menu button (default: true)
 * - headerClassName: Optional - custom class for header
 */
export const DashboardSectionHeader = ({
  title,
  subtitle,
  onBack,
  menuOpen,
  setMenuOpen,
  menuRef,
  menuItems = [],
  showMenu = true,
  headerClassName = 'bid-detail-header-section'
}) => {
  return (
    <div className={headerClassName}>
      <BackButton onClick={onBack} />
      <div className="bid-detail-header-content">
        <h2 className="bid-detail-heading">{title}</h2>
        {subtitle && <p className="bid-detail-location">{subtitle}</p>}
      </div>
      {showMenu && (
        <ProjectMenuDropdown
          isOpen={menuOpen}
          setIsOpen={setMenuOpen}
          menuRef={menuRef}
          menuItems={menuItems}
          buttonClassName="bid-detail-menu-btn"
        />
      )}
    </div>
  );
};

export default DashboardSectionHeader;
