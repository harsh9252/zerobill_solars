import React from 'react';
import '../styles/EmptyState.css';

const DefaultIcon = () => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 13V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7" />
    <path d="M4 13h4l2 3h4l2-3h4v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-5Z" />
  </svg>
);

export default function EmptyState({
  icon = null,
  title = 'No data',
  message = 'There is no data to display',
  action = null,
  actionText = null,
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon || <DefaultIcon />}</div>
      <h3 className="empty-state-title">{title}</h3>
      <p className="empty-state-message">{message}</p>
      {action && actionText && (
        <button type="button" className="empty-state-action" onClick={action}>
          {actionText}
        </button>
      )}
    </div>
  );
}
