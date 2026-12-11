-- 016_projects_phase8: Phase 8 bid spec snapshots on projects, reassignment bid refs, SMS+in_app notification templates
SET NAMES utf8mb4;

-- Split into multiple ALTER statements for TiDB compatibility
ALTER TABLE projects ADD COLUMN platform_fee DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER total_amount;
ALTER TABLE projects ADD COLUMN panel_brand VARCHAR(80) NULL AFTER system_type;
ALTER TABLE projects ADD COLUMN inverter_brand VARCHAR(80) NULL AFTER panel_brand;
ALTER TABLE projects ADD COLUMN cable_brand VARCHAR(80) NULL AFTER inverter_brand;
ALTER TABLE projects ADD COLUMN battery_oem VARCHAR(80) NULL AFTER cable_brand;
ALTER TABLE projects ADD COLUMN warranty_years TINYINT UNSIGNED NULL AFTER battery_oem;
ALTER TABLE projects ADD COLUMN install_weeks TINYINT UNSIGNED NULL AFTER warranty_years;
ALTER TABLE projects ADD COLUMN install_timeline_days SMALLINT UNSIGNED NULL AFTER install_weeks;
ALTER TABLE projects ADD COLUMN expected_completion_at DATETIME NULL AFTER scheduled_start;
ALTER TABLE projects ADD COLUMN bid_specs_snapshot JSON NULL AFTER expected_completion_at;

ALTER TABLE vendor_reassignments
  ADD COLUMN from_bid_id BIGINT UNSIGNED NULL AFTER from_vendor_id,
  ADD COLUMN to_bid_id BIGINT UNSIGNED NULL AFTER to_vendor_id;

INSERT INTO notification_templates (template_key, channel, subject, body) VALUES
  ('project.finalized_winner', 'sms', 'Project Awarded', 'ZBE: Congratulations! You won project {{projectCode}} ({{title}}). Please review the agreement on your dashboard.'),
  ('project.finalized_loser', 'sms', 'Project Awarded', 'ZBE: "{{title}}" has been awarded to another vendor. Thank you for bidding.'),
  ('project.finalized_customer', 'in_app', 'Vendor finalized', 'Your project {{projectCode}} ("{{title}}") has been created with {{vendorName}}. Download your agreement anytime.'),
  ('project.finalized_customer', 'sms', 'Project Created', 'ZBE: Vendor {{vendorName}} finalized! Your Project Code is {{projectCode}} for "{{title}}".'),
  ('project.reassigned_old_vendor', 'in_app', 'Project reassigned', 'Project {{projectCode}} ("{{title}}") has been reassigned away from your account. Reason: {{reason}}'),
  ('project.reassigned_old_vendor', 'sms', 'Project Reassigned', 'ZBE: Project {{projectCode}} ({{title}}) has been reassigned to another vendor. Reason: {{reason}}'),
  ('project.reassigned_new_vendor', 'in_app', 'New project assigned', 'Project {{projectCode}} ("{{title}}") has been assigned to you. Please review the updated agreement.'),
  ('project.reassigned_new_vendor', 'sms', 'Project Assigned', 'ZBE: Project {{projectCode}} ({{title}}) has been assigned to you. Check your ZBE vendor dashboard.'),
  ('project.reassigned_customer', 'in_app', 'Vendor updated for your project', 'Your project {{projectCode}} ("{{title}}") has been reassigned to {{newVendorName}}. Reason: {{reason}}'),
  ('project.reassigned_customer', 'sms', 'Vendor Updated', 'ZBE: Project {{projectCode}} vendor has been updated to {{newVendorName}}. Reason: {{reason}}')
ON DUPLICATE KEY UPDATE
  subject = VALUES(subject),
  body = VALUES(body),
  is_active = 1;
