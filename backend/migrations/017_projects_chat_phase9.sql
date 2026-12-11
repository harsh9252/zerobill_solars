-- 017_projects_chat_phase9: Phase 9 project document metadata, chat thread uniqueness & backfill, notification templates
SET NAMES utf8mb4;

-- Split into separate statements for TiDB compatibility
ALTER TABLE project_documents ADD COLUMN milestone_id BIGINT UNSIGNED NULL AFTER update_id;
ALTER TABLE project_documents ADD COLUMN size_bytes INT UNSIGNED NULL AFTER mime_type;
ALTER TABLE project_documents ADD KEY idx_pd_milestone (milestone_id);

-- Ensure at most one chat thread per project and backfill any Phase 8 projects without a thread
ALTER TABLE chat_threads
  ADD UNIQUE KEY uq_thread_project (project_id);

INSERT IGNORE INTO chat_threads (project_id, requirement_id, bid_id, customer_id, vendor_id)
SELECT p.id, p.requirement_id, p.bid_id, p.customer_id, p.vendor_id
FROM projects p
WHERE NOT EXISTS (
  SELECT 1 FROM chat_threads ct WHERE ct.project_id = p.id
);

INSERT INTO notification_templates (template_key, channel, subject, body) VALUES
  ('project.update_posted', 'in_app', 'New project update', 'Vendor posted a progress update on {{projectCode}} ("{{title}}") — {{progressPct}}% complete.'),
  ('project.schedule_updated', 'in_app', 'Installation schedule updated', 'Installation schedule has been updated for {{projectCode}} ("{{title}}").'),
  ('project.milestone_updated', 'in_app', 'Milestone updated', 'Milestone "{{milestoneTitle}}" was updated on {{projectCode}} ("{{title}}").'),
  ('project.cancelled', 'in_app', 'Project cancelled', 'Project {{projectCode}} ("{{title}}") was cancelled by the customer.'),
  ('project.cancelled', 'sms', 'Project Cancelled', 'ZBE: Project {{projectCode}} ({{title}}) has been cancelled by the customer.'),
  ('payment.proof_submitted', 'in_app', 'Payment proof submitted', 'Payment proof of Rs. {{amount}} for {{projectCode}} is awaiting verification.'),
  ('chat.new_message', 'in_app', 'New message on {{projectCode}}', '{{senderName}} sent a message on {{projectCode}}: {{preview}}')
ON DUPLICATE KEY UPDATE
  subject = VALUES(subject),
  body = VALUES(body),
  is_active = 1;
