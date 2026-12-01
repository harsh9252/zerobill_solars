import React from 'react';

/**
 * Reusable project menu dropdown component
 * Consolidates menu button and dropdown menu logic
 * Eliminates 3 repeated menu structure instances
 * 
 * Props:
 * - isOpen: Boolean - whether dropdown is open
 * - setIsOpen: Function - to toggle dropdown
 * - menuRef: Ref object - to attach to wrapper for click-outside detection
 * - menuItems: Array of menu items:
 *   [
 *     {
 *       label: string,
 *       icon: SVG JSX,
 *       onClick: function,
 *       className: string (optional, e.g., 'cancel', 'help')
 *     }
 *   ]
 * - buttonClassName: Optional - custom class for menu button
 */
export const ProjectMenuDropdown = ({ 
  isOpen, 
  setIsOpen, 
  menuRef, 
  menuItems = [],
  buttonClassName = 'menu-btn'
}) => {
  return (
    <div ref={menuRef}>
      <button 
        className={buttonClassName} 
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open menu"
        aria-expanded={isOpen}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <circle cx="5" cy="12" r="2"/>
          <circle cx="12" cy="12" r="2"/>
          <circle cx="19" cy="12" r="2"/>
        </svg>
      </button>
      {isOpen && (
        <div className="project-menu-dropdown">
          {menuItems.map((item, index) => (
            <button
              key={index}
              className={`project-menu-item ${item.className || ''}`}
              onClick={() => {
                item.onClick?.();
                setIsOpen(false);
              }}
            >
              {item.icon && item.icon}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProjectMenuDropdown;
