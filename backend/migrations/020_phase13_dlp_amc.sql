-- 020_phase13_dlp_amc: DLP escalation/fraud, AMC bid-based & fixed plans, visits, service reports, and background jobs
SET NAMES utf8mb4;

-- Platform settings for Phase 13
INSERT INTO platform_settings (setting_key, setting_value, value_type, group_name, description, is_public) VALUES
  ('amc_mode', 'bidding', 'string', 'after_sales', 'AMC mode: bidding | plans | both', 1),
  ('dlp_reminder_days_before', '30', 'number', 'after_sales', 'Days before DLP expiry to send reminder', 0),
  ('amc_renewal_reminder_days_before', '30', 'number', 'after_sales', 'Days before AMC expiry to send renewal reminder', 0)
ON DUPLICATE KEY UPDATE
  description = VALUES(description),
  is_public = VALUES(is_public);

-- Split into separate statements for TiDB compatibility
ALTER TABLE requirements ADD COLUMN amc_visits_per_year TINYINT UNSIGNED NULL AFTER amc_duration_months;
ALTER TABLE requirements ADD COLUMN amc_coverage JSON NULL AFTER amc_visits_per_year;
ALTER TABLE requirements ADD COLUMN site_name VARCHAR(160) NULL AFTER amc_coverage;

-- Split into separate statements for TiDB compatibility
ALTER TABLE bids ADD COLUMN amc_response_time VARCHAR(80) NULL AFTER amc_coverage;
ALTER TABLE bids ADD COLUMN amc_parts_included TINYINT(1) NULL AFTER amc_response_time;
ALTER TABLE bids ADD COLUMN amc_terms TEXT NULL AFTER amc_parts_included;

-- AMC-NNNNN code counter
CREATE TABLE IF NOT EXISTS amc_code_counters (
  id TINYINT UNSIGNED PRIMARY KEY,
  last_seq INT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO amc_code_counters (id, last_seq) VALUES (1, 0);

-- Split into separate statements for TiDB compatibility
ALTER TABLE amc_subscriptions ADD COLUMN capacity_kw DECIMAL(10,2) NULL AFTER site_name;
ALTER TABLE amc_subscriptions ADD COLUMN property_type ENUM('residential','commercial','industrial') NULL AFTER capacity_kw;
ALTER TABLE amc_subscriptions ADD COLUMN city VARCHAR(80) NULL AFTER property_type;
ALTER TABLE amc_subscriptions ADD COLUMN state VARCHAR(80) NULL AFTER city;
ALTER TABLE amc_subscriptions ADD COLUMN duration_months TINYINT UNSIGNED NOT NULL DEFAULT 12 AFTER monthly_price;
ALTER TABLE amc_subscriptions ADD COLUMN payment_id BIGINT UNSIGNED NULL AFTER monthly_price;
ALTER TABLE amc_subscriptions ADD COLUMN payment_status ENUM('pending','paid') NOT NULL DEFAULT 'pending' AFTER payment_id;
ALTER TABLE amc_subscriptions ADD COLUMN renewed_from_id BIGINT UNSIGNED NULL AFTER status;
ALTER TABLE amc_subscriptions ADD COLUMN notes TEXT NULL AFTER renewed_from_id;
ALTER TABLE amc_subscriptions ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at;

-- Split into separate statements for TiDB compatibility
ALTER TABLE amc_visits MODIFY COLUMN status ENUM('pending','scheduled','completed','missed','cancelled') NOT NULL DEFAULT 'pending';
ALTER TABLE amc_visits ADD COLUMN scheduled_by ENUM('customer','vendor','admin') NOT NULL DEFAULT 'vendor' AFTER status;
ALTER TABLE amc_visits ADD COLUMN description TEXT NULL AFTER reason;
ALTER TABLE amc_visits ADD COLUMN notes TEXT NULL AFTER description;
ALTER TABLE amc_visits ADD COLUMN next_visit_on DATE NULL AFTER completed_on;
ALTER TABLE amc_visits ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE amc_visits ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- Split into separate statements for TiDB compatibility
ALTER TABLE service_reports ADD COLUMN checklist JSON NULL AFTER summary;
ALTER TABLE service_reports ADD COLUMN original_name VARCHAR(190) NULL AFTER file_path;

-- AMC visit & report attachments
CREATE TABLE IF NOT EXISTS amc_attachments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subscription_id BIGINT UNSIGNED NOT NULL,
  visit_id BIGINT UNSIGNED NULL,
  report_id BIGINT UNSIGNED NULL,
  uploaded_by_role ENUM('customer','vendor','admin') NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  original_name VARCHAR(190) NULL,
  mime_type VARCHAR(80) NULL,
  size_bytes INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_amc_att_sub (subscription_id),
  KEY idx_amc_att_visit (visit_id),
  FOREIGN KEY (subscription_id) REFERENCES amc_subscriptions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Split into separate statements for TiDB compatibility
ALTER TABLE dlp_requests ADD COLUMN blocked_entity ENUM('none','customer','vendor') NULL AFTER admin_decision;
ALTER TABLE dlp_requests ADD COLUMN fraud_reason VARCHAR(500) NULL AFTER admin_note;

-- DB jobs table for node-cron + failure tracking
CREATE TABLE IF NOT EXISTS background_jobs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_name VARCHAR(80) NOT NULL,
  status ENUM('running','success','failed') NOT NULL DEFAULT 'running',
  processed_count INT UNSIGNED NOT NULL DEFAULT 0,
  details JSON NULL,
  error_message TEXT NULL,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finished_at DATETIME NULL,
  KEY idx_jobs_name_status (job_name, status, started_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Notification templates for Phase 13
INSERT INTO notification_templates (template_key, channel, subject, body) VALUES
  ('dlp.escalated', 'in_app', 'DLP request escalated ({{requestCode}})', 'DLP request {{requestCode}} for {{projectCode}} was escalated to ZBE Admin: {{reason}}'),
  ('dlp.escalated', 'sms', 'DLP Escalated', 'ZBE: DLP request {{requestCode}} ({{projectCode}}) has been escalated for admin review.'),
  ('amc.created', 'in_app', 'AMC contract activated ({{contractCode}})', 'AMC contract {{contractCode}} is active with {{vendorName}} ({{visits}} visits, Rs. {{totalCost}}).'),
  ('amc.created', 'sms', 'AMC Activated', 'ZBE: AMC {{contractCode}} is now active ({{visits}} visits/yr).'),
  ('amc.assigned', 'in_app', 'New AMC contract assigned ({{contractCode}})', 'You have been assigned AMC contract {{contractCode}} for {{siteName}}.'),
  ('amc.visit_scheduled', 'in_app', 'AMC visit scheduled ({{contractCode}})', 'Visit #{{visitNo}} for {{contractCode}} scheduled on {{date}} ({{reason}}).'),
  ('amc.visit_completed', 'in_app', 'AMC visit completed ({{contractCode}})', 'Visit #{{visitNo}} for {{contractCode}} is completed. Service report is ready to download.'),
  ('amc.renewal', 'sms', 'AMC Renewal Reminder', 'ZBE: Your AMC {{contractCode}} expires on {{date}}. Renew now to keep coverage active.')
ON DUPLICATE KEY UPDATE
  subject = VALUES(subject),
  body = VALUES(body),
  is_active = 1;
