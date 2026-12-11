-- 019_phase12_completion_reviews_issues: completion OTP storage, review vendor rating & performance sync, issue mediation, support ticket replies
SET NAMES utf8mb4;

ALTER TABLE completion_otps
  ADD COLUMN otp_encrypted VARCHAR(255) NULL AFTER code_hash;

-- Split into separate statements for TiDB compatibility
ALTER TABLE projects ADD COLUMN completion_requested_at DATETIME NULL AFTER started_at;
ALTER TABLE projects ADD COLUMN completion_note VARCHAR(500) NULL AFTER completion_requested_at;
ALTER TABLE projects ADD COLUMN otp_withheld_reason VARCHAR(500) NULL AFTER completion_note;
ALTER TABLE projects ADD COLUMN otp_withheld_at DATETIME NULL AFTER otp_withheld_reason;

ALTER TABLE reviews
  ADD COLUMN rating_vendor TINYINT UNSIGNED NULL AFTER rating_overall;

-- Split into separate statements for TiDB compatibility
ALTER TABLE vendor_performance ADD COLUMN rating_avg DECIMAL(3,2) NOT NULL DEFAULT 0 AFTER ranking_score;
ALTER TABLE vendor_performance ADD COLUMN rating_count INT UNSIGNED NOT NULL DEFAULT 0 AFTER rating_avg;

UPDATE vendor_performance vp
JOIN vendors v ON vp.vendor_id = v.id
SET vp.rating_avg = COALESCE(v.rating_avg, 0),
    vp.rating_count = COALESCE(v.rating_count, 0),
    vp.completed_projects = COALESCE(v.projects_completed, vp.completed_projects);

-- Split into separate statements for TiDB compatibility
ALTER TABLE issue_comments ADD COLUMN author_role VARCHAR(30) NULL AFTER author_id;
ALTER TABLE issue_comments ADD COLUMN is_mediation TINYINT(1) NOT NULL DEFAULT 0 AFTER kind;

-- Split into separate statements for TiDB compatibility
ALTER TABLE support_tickets ADD COLUMN attachment_path VARCHAR(255) NULL AFTER message;
ALTER TABLE support_tickets ADD COLUMN admin_reply TEXT NULL AFTER status;
ALTER TABLE support_tickets ADD COLUMN replied_by BIGINT UNSIGNED NULL AFTER admin_reply;
ALTER TABLE support_tickets ADD COLUMN replied_at DATETIME NULL AFTER replied_by;
ALTER TABLE support_tickets ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at;

INSERT INTO notification_templates (template_key, channel, subject, body) VALUES
  ('completion.requested', 'in_app', 'Installation ready for inspection', 'Vendor requested completion for {{projectCode}} ("{{title}}"). Inspect first, then share OTP {{otp}} to complete.'),
  ('completion.requested', 'sms', 'Completion OTP', 'ZBE: Inspect {{projectCode}} first. Your completion OTP is {{otp}}. Share only when satisfied.'),
  ('completion.withheld', 'in_app', 'Completion OTP withheld', 'Customer withheld completion OTP for {{projectCode}} ("{{title}}"). Reason: {{reason}}'),
  ('completion.withheld', 'sms', 'Completion Withheld', 'ZBE: Customer withheld completion OTP for {{projectCode}}. Reason: {{reason}}'),
  ('project.completed_customer', 'in_app', 'Project completed', 'Project {{projectCode}} ("{{title}}") is completed. Your {{dlpMonths}}-month DLP is active and you can now submit a review.'),
  ('project.completed_customer', 'sms', 'Project Completed', 'ZBE: Project {{projectCode}} is completed! Your {{dlpMonths}}-month DLP is now active.'),
  ('project.completed_vendor', 'in_app', 'Project completed', 'Project {{projectCode}} ("{{title}}") has been marked completed. Final milestone is released for finance review.'),
  ('project.completed_vendor', 'sms', 'Project Completed', 'ZBE: Project {{projectCode}} is marked completed. Final milestone sent for finance review.'),
  ('review.submitted', 'in_app', 'New customer review', 'You received a {{rating}}-star review for project {{projectCode}} ("{{title}}").'),
  ('review.reply', 'in_app', 'Vendor replied to your review', '{{vendorName}} replied to your review on project {{projectCode}}.'),
  ('issue.created', 'in_app', 'New issue raised', 'Issue {{issueCode}} ("{{category}}") was raised{{projectSuffix}}.'),
  ('issue.updated', 'in_app', 'Issue update ({{issueCode}})', '{{summary}}'),
  ('dlp.requested', 'in_app', 'New DLP service request', 'DLP request {{requestCode}} raised for {{projectCode}} ({{reason}}).'),
  ('dlp.updated', 'in_app', 'DLP request update ({{requestCode}})', '{{summary}}'),
  ('support.ticket_created', 'in_app', 'New support ticket', 'Support ticket #{{ticketId}} ("{{subject}}") submitted.'),
  ('support.ticket_replied', 'in_app', 'Support ticket update', 'ZBE Support updated ticket #{{ticketId}} ("{{subject}}"): {{status}}')
ON DUPLICATE KEY UPDATE
  subject = VALUES(subject),
  body = VALUES(body),
  is_active = 1;
