-- 021_jobs: scheduled_jobs + job_runs, bidding_closed/extension tracking, reminder flags, settings & notification templates
SET NAMES utf8mb4;

-- Scheduled jobs queue (SELECT/UPDATE atomic locking, retry with attempts limit)
CREATE TABLE IF NOT EXISTS scheduled_jobs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_key VARCHAR(80) NOT NULL,
  run_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  payload JSON NULL,
  status ENUM('pending','running','done','failed') NOT NULL DEFAULT 'pending',
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  max_attempts TINYINT UNSIGNED NOT NULL DEFAULT 3,
  last_error TEXT NULL,
  locked_at DATETIME NULL,
  locked_by VARCHAR(64) NULL,
  finished_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_sched_due (status, locked_at, run_at),
  KEY idx_sched_key (job_key, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Job execution log
CREATE TABLE IF NOT EXISTS job_runs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  scheduled_job_id BIGINT UNSIGNED NULL,
  job_key VARCHAR(80) NOT NULL,
  status ENUM('running','success','failed') NOT NULL DEFAULT 'running',
  processed_count INT UNSIGNED NOT NULL DEFAULT 0,
  details JSON NULL,
  error_message TEXT NULL,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at DATETIME NULL,
  KEY idx_job_runs_key (job_key, status, started_at),
  FOREIGN KEY (scheduled_job_id) REFERENCES scheduled_jobs(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Split into separate statements for TiDB compatibility
ALTER TABLE requirements MODIFY COLUMN status ENUM(
    'draft',
    'submitted',
    'under_review',
    'needs_changes',
    'awaiting_estimation',
    'approved',
    'open_for_bidding',
    'bidding',
    'bidding_closed',
    'finalized',
    'cancelled',
    'rejected'
  ) NOT NULL DEFAULT 'submitted';
ALTER TABLE requirements ADD COLUMN bidding_extensions_count TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER bidding_deadline;
ALTER TABLE requirements ADD COLUMN bidding_closed_at DATETIME NULL AFTER bidding_extensions_count;

-- Split into separate statements for TiDB compatibility
ALTER TABLE dlp_records ADD COLUMN reminder_30_sent_at DATETIME NULL AFTER reminder_sent_at;
ALTER TABLE dlp_records ADD COLUMN reminder_7_sent_at DATETIME NULL AFTER reminder_30_sent_at;

-- Split into separate statements for TiDB compatibility
ALTER TABLE amc_subscriptions ADD COLUMN reminder_30_sent_at DATETIME NULL AFTER renewal_reminder_sent_at;
ALTER TABLE amc_subscriptions ADD COLUMN reminder_7_sent_at DATETIME NULL AFTER reminder_30_sent_at;

-- Milestone payment reminder flag
ALTER TABLE payment_schedules
  ADD COLUMN reminder_sent_at DATETIME NULL AFTER status;

-- Stale vendor KYC reminder flag
ALTER TABLE vendors
  ADD COLUMN kyc_stale_reminded_at DATETIME NULL AFTER kyc_submitted_at;

-- Helpful reporting indexes (safe if already present)
CREATE INDEX IF NOT EXISTS idx_pay_created ON payments (created_at, status, fee_type);
CREATE INDEX IF NOT EXISTS idx_req_created ON requirements (created_at, status);
CREATE INDEX IF NOT EXISTS idx_proj_created ON projects (created_at, status);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs (created_at, action);

-- Platform settings for Phase 15 jobs
INSERT INTO platform_settings (setting_key, setting_value, value_type, group_name, description, is_public) VALUES
  ('zero_bid_extension_days', '3', 'number', 'bidding', 'Days to automatically extend bidding deadline when 0 bids exist', 0),
  ('zero_bid_max_extensions', '2', 'number', 'bidding', 'Maximum automatic zero-bid deadline extensions before alerting admin', 0),
  ('vendor_kyc_stale_hours', '48', 'number', 'vendors', 'Hours after KYC submission before reminding admins', 0),
  ('milestone_payment_reminder_days', '2', 'number', 'payments', 'Days before unpaid milestone due date to remind customer', 0),
  ('job_max_attempts', '3', 'number', 'jobs', 'Maximum retry attempts for failed scheduled jobs', 0)
ON DUPLICATE KEY UPDATE
  description = VALUES(description);

-- Notification templates for Phase 15 events
INSERT INTO notification_templates (template_key, channel, subject, body) VALUES
  ('bidding.closed', 'in_app', 'Bidding closed — compare bids ({{requirementCode}})', 'Bidding has closed for "{{title}}" ({{requirementCode}}). You have {{bidsCount}} live bid(s) ready to compare and finalize.'),
  ('bidding.extended', 'in_app', 'Bidding deadline extended ({{requirementCode}})', 'No bids were received for "{{title}}" ({{requirementCode}}). Deadline extended by {{days}} day(s) to {{deadline}} (extension {{extensionCount}}/{{maxExtensions}}).'),
  ('bidding.max_extensions', 'in_app', 'Zero-bid requirement needs action ({{requirementCode}})', 'Requirement "{{title}}" ({{requirementCode}}) reached {{maxExtensions}} automatic zero-bid extensions and still has 0 bids. Please review.'),
  ('payment.milestone_reminder', 'in_app', 'Milestone payment due soon ({{projectCode}})', 'Milestone "{{milestoneTitle}}" (Rs. {{amount}}) for project {{projectCode}} is due on {{dueOn}}.'),
  ('payment.milestone_reminder', 'sms', 'Payment Reminder', 'ZBE: Milestone {{milestoneTitle}} (Rs. {{amount}}) for {{projectCode}} is due on {{dueOn}}.'),
  ('vendor.kyc_submitted', 'in_app', 'New vendor KYC submitted', 'Vendor "{{companyName}}" submitted KYC documents for review.'),
  ('vendor.kyc_stale', 'in_app', 'Pending vendor KYC > {{hours}}h', '{{count}} vendor KYC application(s) have been pending review for over {{hours}} hours: {{vendors}}.'),
  ('loan.status', 'in_app', 'Loan application update', 'Your solar financing application #{{loanId}} status is now: {{status}}.'),
  ('ad.campaign_status', 'in_app', 'Ad campaign update', 'Your ad campaign "{{title}}" status is now: {{status}}.')
ON DUPLICATE KEY UPDATE
  subject = VALUES(subject),
  body = VALUES(body),
  is_active = 1;
