-- 015_bids_phase7: Phase 7 bid details, customer rejection tracking, unlock gateway refs, battery brands, notification templates
SET NAMES utf8mb4;

ALTER TABLE bids
  ADD COLUMN warranty_details JSON NULL AFTER warranty_years,
  ADD COLUMN install_timeline_days SMALLINT UNSIGNED NULL AFTER install_weeks,
  ADD COLUMN specs JSON NULL AFTER payment_terms,
  ADD COLUMN financing_assist TINYINT(1) NOT NULL DEFAULT 0 AFTER emi_available,
  ADD COLUMN customer_rejected_at DATETIME NULL AFTER reject_reason,
  ADD COLUMN customer_reject_reason VARCHAR(500) NULL AFTER customer_rejected_at;

ALTER TABLE bid_documents
  ADD COLUMN size_bytes INT UNSIGNED NULL AFTER mime_type;

ALTER TABLE bid_unlocks
  ADD COLUMN gateway_provider VARCHAR(30) NULL AFTER payment_id,
  ADD COLUMN gateway_order_id VARCHAR(80) NULL AFTER gateway_provider,
  ADD COLUMN gateway_payment_id VARCHAR(80) NULL AFTER gateway_order_id;

INSERT INTO master_categories (category, code, label, sort_order) VALUES
  ('battery_brand', 'luminous', 'Luminous', 1),
  ('battery_brand', 'exide', 'Exide', 2),
  ('battery_brand', 'amaron', 'Amaron', 3),
  ('battery_brand', 'tata-green', 'Tata Green', 4),
  ('battery_brand', 'livguard', 'Livguard', 5)
ON DUPLICATE KEY UPDATE label = VALUES(label), sort_order = VALUES(sort_order);

INSERT INTO notification_templates (template_key, channel, subject, body) VALUES
  ('bid.submitted', 'in_app', 'New bid awaiting verification', 'Vendor {{vendorName}} submitted a bid on "{{title}}" ({{requirementCode}}) awaiting verification.'),
  ('bid.approved', 'in_app', 'Your bid is live', 'Your bid on "{{title}}" ({{requirementCode}}) has been verified and is now live for the customer.'),
  ('bid.info_requested', 'in_app', 'Customer requested info on your bid', 'Customer asked a question on your bid for "{{title}}" ({{requirementCode}}): {{message}}'),
  ('bid.info_replied', 'in_app', 'Vendor replied to your question', '{{vendorName}} replied to your question on "{{title}}" ({{requirementCode}}).'),
  ('bid.shortlisted', 'in_app', 'Your bid was shortlisted', 'Your bid on "{{title}}" ({{requirementCode}}) was shortlisted by the customer.')
ON DUPLICATE KEY UPDATE
  subject = VALUES(subject),
  body = VALUES(body),
  is_active = 1;
