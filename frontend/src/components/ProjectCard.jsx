import React from 'react';

export default function ProjectCard({ project, onClick }) {
  return (
    <div 
      className={`project-card ${project.type === 'awaiting' ? 'awaiting-card' : ''}`}
      onClick={onClick}
      style={onClick ? { cursor: 'pointer' } : {}}
    >
      <div className="project-header">
        <div className="project-icon">
          {project.icon === 'sun' && (
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="2" />
              <line x1="12" y1="1" x2="12" y2="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <line x1="12" y1="21" x2="12" y2="23" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <line x1="1" y1="12" x2="3" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <line x1="21" y1="12" x2="23" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          )}
          {project.icon === 'folder' && (
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="4" y="6" width="16" height="13" rx="2" stroke="currentColor" strokeWidth="2" />
              <path d="M12 10L9 14H11V16L14 12H12V10Z" fill="currentColor" />
              <rect x="17" y="11" width="2" height="4" rx="0.5" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          )}
        </div>
        <div className="project-info">
          <h3 className="project-name">{project.name}</h3>
          <p className="project-specs">{project.specs}</p>
        </div>
        <span className={`status-badge ${project.type}`}>
          {project.status}
        </span>
      </div>

      {project.type === 'in-progress' && (
        <div className="progress-section">
          <div className="progress-label-row">
            <p className="progress-label">Overall Progress</p>
            <p className="progress-value">{project.progress}% Completed</p>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${project.progress}%` }}></div>
          </div>
        </div>
      )}

      {project.type === 'awaiting' && (
        <div className="bids-section">
          <div className="bids-avatars">
            {[...Array(Math.min(project.bids, 2))].map((_, i) => (
              <div key={i} className="avatar">
                <img src={`https://i.pravatar.cc/48?img=${i}`} alt={`Bidder ${i + 1}`} />
              </div>
            ))}
            {project.bids > 2 && (
              <div className="avatar-plus">
                +{project.bids - 2}
              </div>
            )}
            <span className="bids-count">{project.bids} bids received</span>
          </div>
          <p className="bids-amount">{project.amount}</p>
        </div>
      )}
    </div>
  );
}
