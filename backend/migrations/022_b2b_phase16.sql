-- 022_b2b_phase16: Additions needed to back B2B frontend screens without mock data
SET NAMES utf8mb4;

ALTER TABLE b2b_businesses
  MODIFY COLUMN category ENUM('manufacturer','distributor','dealer','epc') NOT NULL DEFAULT 'dealer';

ALTER TABLE b2b_requirements
  ADD COLUMN docs JSON NULL AFTER notes;

-- Split into separate statements for TiDB compatibility
ALTER TABLE b2b_bids ADD COLUMN items JSON NULL AFTER notes;
ALTER TABLE b2b_bids ADD COLUMN docs JSON NULL AFTER items;

-- Split into separate statements for TiDB compatibility
ALTER TABLE b2b_orders ADD COLUMN payment_method ENUM('platform','outside') NOT NULL DEFAULT 'platform' AFTER status;
ALTER TABLE b2b_orders ADD COLUMN discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER payment_method;
ALTER TABLE b2b_orders ADD COLUMN paid_amount DECIMAL(12,2) NULL AFTER discount_amount;
ALTER TABLE b2b_orders ADD COLUMN txn_id VARCHAR(80) NULL AFTER paid_amount;

CREATE TABLE IF NOT EXISTS b2b_saved_requirements (
  business_id BIGINT UNSIGNED NOT NULL,
  requirement_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (business_id, requirement_id),
  FOREIGN KEY (business_id) REFERENCES b2b_businesses(id) ON DELETE CASCADE,
  FOREIGN KEY (requirement_id) REFERENCES b2b_requirements(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS b2b_disputes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id BIGINT UNSIGNED NOT NULL,
  raised_by_business_id BIGINT UNSIGNED NOT NULL,
  reason VARCHAR(120) NOT NULL,
  description TEXT NULL,
  files JSON NULL,
  status ENUM('open','under_review','resolved') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES b2b_orders(id) ON DELETE CASCADE,
  FOREIGN KEY (raised_by_business_id) REFERENCES b2b_businesses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO platform_settings (setting_key, setting_value, value_type, group_name, description, is_public) VALUES
  ('b2b_platform_discount_percent', '5', 'number', 'b2b', 'B2B on-platform checkout discount percentage', 1)
ON DUPLICATE KEY UPDATE description = VALUES(description), is_public = VALUES(is_public);
