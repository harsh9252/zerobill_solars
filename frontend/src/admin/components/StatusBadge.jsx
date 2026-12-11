import React from 'react';
import '../styles/StatusBadge.css';

export default function StatusBadge({ status, variant = 'default' }) {
  const statusMap = {
    active: { label: 'Active', variant: 'success' },
    inactive: { label: 'Inactive', variant: 'default' },
    suspended: { label: 'Suspended', variant: 'warning' },
    deactivated: { label: 'Deactivated', variant: 'danger' },
    pending: { label: 'Pending', variant: 'info' },
    approved: { label: 'Approved', variant: 'success' },
    rejected: { label: 'Rejected', variant: 'danger' },
    pending_verification: { label: 'Pending Verification', variant: 'warning' },
    verified: { label: 'Live / Verified', variant: 'success' },
    shortlisted: { label: 'Shortlisted', variant: 'info' },
    won: { label: 'Won', variant: 'success' },
    lost: { label: 'Lost', variant: 'default' },
    withdrawn: { label: 'Withdrawn', variant: 'default' },
    draft: { label: 'Draft', variant: 'default' },
    submitted: { label: 'Submitted', variant: 'info' },
    under_review: { label: 'Under Review', variant: 'info' },
    needs_changes: { label: 'Changes Requested', variant: 'warning' },
    awaiting_estimation: { label: 'Awaiting Estimation', variant: 'warning' },
    correction_requested: { label: 'Corrections Requested', variant: 'warning' },
    published: { label: 'Published', variant: 'success' },
    open_for_bidding: { label: 'Open for Bidding', variant: 'success' },
    bidding: { label: 'Bidding', variant: 'success' },
    finalized: { label: 'Finalized', variant: 'success' },
    cancelled: { label: 'Cancelled', variant: 'danger' },
    awaiting_start: { label: 'Awaiting Start', variant: 'info' },
    in_progress: { label: 'In Progress', variant: 'warning' },
    completion_requested: { label: 'Completion Requested', variant: 'info' },
    completed: { label: 'Completed', variant: 'success' },
    disputed: { label: 'Disputed', variant: 'danger' },
    upcoming: { label: 'Upcoming', variant: 'default' },
    due: { label: 'Due', variant: 'warning' },
    paid: { label: 'Paid', variant: 'success' },
    partially_paid: { label: 'Partially Paid', variant: 'warning' },
    proof_submitted: { label: 'Proof Submitted', variant: 'warning' },
    failed: { label: 'Failed', variant: 'danger' },
    refunded: { label: 'Refunded', variant: 'info' },
    released: { label: 'Released', variant: 'success' },
    processed: { label: 'Processed', variant: 'success' },
    overdue: { label: 'Overdue', variant: 'danger' },
    received: { label: 'Received', variant: 'info' },
    cleared: { label: 'Cleared', variant: 'success' },
    returned: { label: 'Returned', variant: 'danger' },
    raised: { label: 'Raised', variant: 'info' },
    vendor_responded: { label: 'Vendor Responded', variant: 'info' },
    escalated: { label: 'Escalated', variant: 'danger' },
    resolved: { label: 'Resolved', variant: 'success' },
    fraud_denied: { label: 'Fraud Denied', variant: 'danger' },
    expired: { label: 'Expired', variant: 'default' },
    success: { label: 'Success', variant: 'success' },
    running: { label: 'Running', variant: 'info' },
  };

  const config = statusMap[status] || { label: status, variant };

  return (
    <span className={`status-badge status-${config.variant}`}>
      {config.label}
    </span>
  );
}
