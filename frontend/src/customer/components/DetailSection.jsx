import React from 'react';

/**
 * Reusable detail section component
 * Used for project details, specifications, documents, etc.
 * Eliminates 10 repeated detail-section JSX instances
 * 
 * Props:
 * - title: Section title (e.g., "LOCATION", "SYSTEM SIZE")
 * - rows: Array of row objects with structure:
 *   [
 *     { 
 *       icon: SVG JSX, 
 *       mainText: string, 
 *       subText: string 
 *     }
 *   ]
 * - showEditBtn: Optional - show edit button (default: false)
 * - onEdit: Optional - callback function when edit button is clicked
 */
export const DetailSection = ({ title, rows = [], showEditBtn = false, onEdit }) => {
  return (
    <div className="detail-section">
      <div className="detail-section-header">
        <h3 className="detail-section-title">{title}</h3>
        {showEditBtn && (
          <button className="detail-edit-btn" onClick={onEdit}>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Edit
          </button>
        )}
      </div>
      <div className="detail-section-content">
        {rows.map((row, index) => (
          <div key={index} className="detail-row">
            {row.icon && <div className="detail-icon">{row.icon}</div>}
            {row.customContent ? (
              row.customContent
            ) : (
              <div className="detail-text">
                <p className="detail-main-text">{row.mainText}</p>
                <p className="detail-sub-text">{row.subText}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default DetailSection;
