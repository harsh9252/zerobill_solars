-- 014_requirements_phase6: Phase 6 status extensions, rejection/cancel metadata, capacity estimation fee_status, notification templates
SET NAMES utf8mb4;

ALTER TABLE requirements
  MODIFY COLUMN status ENUM(
    'draft',
    'submitted',
    'under_review',
    'needs_changes',
    'awaiting_estimation',
    'approved',
    'open_for_bidding',
    'bidding',
    'finalized',
    'cancelled',
    'rejected'
  ) NOT NULL DEFAULT 'submitted',
  ADD COLUMN reject_reason VARCHAR(500) NULL AFTER cancel_reason,
  ADD COLUMN rejected_by BIGINT UNSIGNED NULL AFTER reject_reason,
  ADD COLUMN rejected_at DATETIME NULL AFTER rejected_by,
  ADD COLUMN cancelled_by BIGINT UNSIGNED NULL AFTER cancelled_at,
  ADD COLUMN cancel_description TEXT NULL AFTER cancel_reason;

ALTER TABLE capacity_estimations
  ADD COLUMN fee_status ENUM('pending','paid','waived') NOT NULL DEFAULT 'pending' AFTER fee_amount;

INSERT INTO notification_templates (template_key, channel, subject, body) VALUES
  ('requirement.review', 'in_app', 'New requirement for review', 'Requirement {{requirementCode}} ("{{title}}") was submitted by a customer and awaits review.'),
  ('requirement.changes_requested', 'in_app', 'Changes requested on your requirement', 'Admin requested changes on "{{title}}" ({{requirementCode}}): {{message}}'),
  ('requirement.estimated', 'in_app', 'Capacity estimate ready', 'Recommended capacity of {{capacityKw}} kW was posted for "{{title}}" ({{requirementCode}}).'),
  ('requirement.rejected', 'in_app', 'Requirement rejected', 'Your requirement "{{title}}" ({{requirementCode}}) was rejected: {{reason}}'),
  ('requirement.cancelled', 'in_app', 'Requirement cancelled', 'Requirement "{{title}}" ({{requirementCode}}) was cancelled. {{reason}}'),
  ('requirement.deadline_updated', 'in_app', 'Bidding deadline updated', 'Bidding deadline for "{{title}}" ({{requirementCode}}) is now {{deadline}}.')
ON DUPLICATE KEY UPDATE
  subject = VALUES(subject),
  body = VALUES(body),
  is_active = 1;
