-- 008_payments: customer pays ZBE first; vendor settlement = received - platform fee. Money = DECIMAL(12,2).
SET NAMES utf8mb4;

CREATE TABLE payment_schedules (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id BIGINT UNSIGNED NOT NULL,
  milestone_id BIGINT UNSIGNED NULL,
  seq TINYINT UNSIGNED NOT NULL,
  title VARCHAR(120) NOT NULL,
  percent DECIMAL(5,2) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  due_on DATE NULL,
  status ENUM('upcoming','due','partially_paid','paid','overdue') NOT NULL DEFAULT 'upcoming',
  UNIQUE KEY uq_ps (project_id, seq),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (milestone_id) REFERENCES project_milestones(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Every money-in row, project or not. project fees carry project_code; others carry fee_type.
CREATE TABLE payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  payer_id BIGINT UNSIGNED NOT NULL,
  fee_type ENUM('milestone','bid_unlock','capacity_estimation','landbank_access','ad_purchase','amc','other') NOT NULL,
  project_id BIGINT UNSIGNED NULL,
  project_code VARCHAR(30) NULL,
  schedule_id BIGINT UNSIGNED NULL,
  requirement_id BIGINT UNSIGNED NULL,
  amount DECIMAL(12,2) NOT NULL,
  gst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  method ENUM('online','offline') NOT NULL DEFAULT 'online',
  status ENUM('pending','proof_submitted','verified','failed','refunded') NOT NULL DEFAULT 'pending',
  gateway_provider VARCHAR(30) NULL,
  gateway_order_id VARCHAR(80) NULL,
  gateway_payment_id VARCHAR(80) NULL,
  idempotency_key VARCHAR(80) NULL,                    -- gateway callbacks must be idempotent
  verified_by BIGINT UNSIGNED NULL,
  verified_at DATETIME NULL,
  reject_reason VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pay_idem (idempotency_key),
  KEY idx_pay_project (project_id, status),
  KEY idx_pay_payer (payer_id, fee_type),
  FOREIGN KEY (payer_id) REFERENCES users(id),
  FOREIGN KEY (project_id) REFERENCES projects(id),
  FOREIGN KEY (schedule_id) REFERENCES payment_schedules(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE payment_proofs (                          -- offline payment screenshots / UTR
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  payment_id BIGINT UNSIGNED NOT NULL,
  utr_reference VARCHAR(60) NULL,
  file_path VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Platform fee = flat per-kW rate x capacity, recorded when a project is finalized. Append-only.
CREATE TABLE platform_fee_ledger (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id BIGINT UNSIGNED NOT NULL,
  project_code VARCHAR(30) NOT NULL,
  entry_type ENUM('fee_due','fee_collected','fee_waived','fee_reversed') NOT NULL,
  rate_per_kw DECIMAL(12,2) NOT NULL,
  capacity_kw DECIMAL(10,2) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  note VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_pfl (project_id),
  FOREIGN KEY (project_id) REFERENCES projects(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE settlements (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id BIGINT UNSIGNED NOT NULL,
  project_code VARCHAR(30) NOT NULL,
  vendor_id BIGINT UNSIGNED NOT NULL,
  gross_amount DECIMAL(12,2) NOT NULL,
  platform_fee DECIMAL(12,2) NOT NULL,
  net_amount DECIMAL(12,2) NOT NULL,
  status ENUM('pending','approved','released','failed') NOT NULL DEFAULT 'pending',
  released_by BIGINT UNSIGNED NULL,
  released_at DATETIME NULL,
  vendor_confirmed_at DATETIME NULL,
  payout_reference VARCHAR(80) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_set_vendor (vendor_id, status),
  FOREIGN KEY (project_id) REFERENCES projects(id),
  FOREIGN KEY (vendor_id) REFERENCES vendors(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE invoices (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_no VARCHAR(30) NOT NULL UNIQUE,
  invoice_type ENUM('customer_receipt','platform_fee','settlement','amc','other') NOT NULL,
  payment_id BIGINT UNSIGNED NULL,
  project_code VARCHAR(30) NULL,
  billed_to_user_id BIGINT UNSIGNED NULL,
  billed_to_vendor_id BIGINT UNSIGNED NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  gst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  total DECIMAL(12,2) NOT NULL,
  file_path VARCHAR(255) NULL,
  issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE refunds (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  payment_id BIGINT UNSIGNED NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  reason VARCHAR(255) NULL,
  status ENUM('requested','approved','processed','rejected') NOT NULL DEFAULT 'requested',
  requested_by BIGINT UNSIGNED NULL,
  processed_by BIGINT UNSIGNED NULL,
  processed_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (payment_id) REFERENCES payments(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
