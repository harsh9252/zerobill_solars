import React from 'react';
import { useNavigate } from 'react-router-dom';
import leafLogo from '../../assets/leaf.png';
import '../styles/Unauthorized.css';

export default function Unauthorized() {
  const navigate = useNavigate();

  return (
    <div className="unauthorized-container">
      <div className="unauthorized-box">
        <div className="unauthorized-brand">
          <img src={leafLogo} alt="Zero Bill Energy" />
          <span>ZBE Admin Console</span>
        </div>

        <div className="unauthorized-icon" aria-hidden="true">
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
            <path d="M15 9l-6 6M9 9l6 6" />
          </svg>
        </div>

        <div className="unauthorized-code">403</div>
        <h1>Access Denied</h1>
        <p>
          Your current administrator role does not include permission to view this section. Contact a Super Admin if you need additional access.
        </p>

        <div className="unauthorized-actions">
          <button
            type="button"
            onClick={() => navigate('/admin/dashboard')}
            className="unauthorized-btn"
          >
            Back to Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/login')}
            className="unauthorized-btn-secondary"
          >
            Switch Account
          </button>
        </div>
      </div>
    </div>
  );
}
