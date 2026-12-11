-- 018_payments_phase10: pending wallet balance, settlement payment/milestone links, invoice gst_percent, notification templates
SET NAMES utf8mb4;

ALTER TABLE vendor_wallets
  ADD COLUMN pending_balance DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER balance;

-- Split into separate statements for TiDB compatibility
ALTER TABLE settlements ADD COLUMN payment_id BIGINT UNSIGNED NULL AFTER vendor_id;
ALTER TABLE settlements ADD COLUMN schedule_id BIGINT UNSIGNED NULL AFTER payment_id;
ALTER TABLE settlements ADD COLUMN milestone_id BIGINT UNSIGNED NULL AFTER schedule_id;
ALTER TABLE settlements ADD COLUMN note VARCHAR(255) NULL AFTER payout_reference;
ALTER TABLE settlements ADD KEY idx_set_payment (payment_id);
ALTER TABLE settlements ADD KEY idx_set_milestone (milestone_id);

-- Split into separate statements for TiDB compatibility
ALTER TABLE invoices ADD COLUMN gst_percent DECIMAL(5,2) NOT NULL DEFAULT 0 AFTER subtotal;
ALTER TABLE invoices ADD COLUMN note VARCHAR(255) NULL AFTER file_path;

-- Ensure all existing vendors have a vendor_wallets row and sync pending_balance from pending/approved settlements
INSERT IGNORE INTO vendor_wallets (vendor_id, balance, pending_balance)
SELECT id, 0, 0 FROM vendors;

UPDATE vendor_wallets vw
LEFT JOIN (
  SELECT vendor_id, COALESCE(SUM(net_amount), 0) AS pending_sum
  FROM settlements
  WHERE status IN ('pending', 'approved')
  GROUP BY vendor_id
) s ON s.vendor_id = vw.vendor_id
SET vw.pending_balance = COALESCE(s.pending_sum, 0);

INSERT INTO notification_templates (template_key, channel, subject, body) VALUES
  ('payment.received_vendor', 'in_app', 'Milestone payment received', 'Customer paid Rs. {{amount}} for {{projectCode}}. Net payout Rs. {{netAmount}} is pending release.'),
  ('payment.rejected', 'in_app', 'Payment proof rejected', 'Your offline payment proof of Rs. {{amount}} for {{projectCode}} was rejected: {{reason}}'),
  ('payment.refunded', 'in_app', 'Payment refunded', 'A refund of Rs. {{amount}} for payment #{{paymentId}} has been processed. Reason: {{reason}}'),
  ('settlement.released', 'sms', 'Settlement Released', 'ZBE: Rs. {{amount}} for project {{projectCode}} has been released to your registered bank account.')
ON DUPLICATE KEY UPDATE
  subject = VALUES(subject),
  body = VALUES(body),
  is_active = 1;
