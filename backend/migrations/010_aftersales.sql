-- 010_aftersales: reviews, issues/disputes (Disputes.jsx), DLP (DefectLiability.jsx), AMC (AnnualMaintenance.jsx, VendorAMCDetails.jsx)
SET NAMES utf8mb4;

CREATE TABLE reviews (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id BIGINT UNSIGNED NOT NULL UNIQUE,         -- one review per completed project
  customer_id BIGINT UNSIGNED NOT NULL,
  vendor_id BIGINT UNSIGNED NOT NULL,
  rating_overall TINYINT UNSIGNED NOT NULL,
  rating_platform TINYINT UNSIGNED NULL,
  rating_quality TINYINT UNSIGNED NULL,
  rating_professionalism TINYINT UNSIGNED NULL,
  rating_timeline TINYINT UNSIGNED NULL,
  feedback TEXT NULL,                                 -- 'vendorFeedback'
  editable_until DATETIME NULL,                       -- from review edit window setting
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_rev_vendor (vendor_id),
  FOREIGN KEY (project_id) REFERENCES projects(id),
  FOREIGN KEY (customer_id) REFERENCES users(id),
  FOREIGN KEY (vendor_id) REFERENCES vendors(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE review_photos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  review_id BIGINT UNSIGNED NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE review_replies (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  review_id BIGINT UNSIGNED NOT NULL,
  vendor_id BIGINT UNSIGNED NOT NULL,
  reply TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Disputes.jsx: ref = project code, dspId = 'DSP- 09397'. Same table serves general issues.
CREATE TABLE issues (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  issue_code VARCHAR(30) NOT NULL UNIQUE,             -- 'DSP-09397'
  project_id BIGINT UNSIGNED NULL,
  raised_by BIGINT UNSIGNED NOT NULL,
  against_vendor_id BIGINT UNSIGNED NULL,
  category VARCHAR(80) NOT NULL,                      -- 'Delayed Installation', 'Quality Issue', ...
  description TEXT NOT NULL,
  status ENUM('open','under_review','resolved','closed','reopened') NOT NULL DEFAULT 'open',
  assigned_to BIGINT UNSIGNED NULL,
  expected_resolution_on DATE NULL,
  resolved_at DATETIME NULL,
  resolution_note VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_issue_status (status),
  KEY idx_issue_user (raised_by),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
  FOREIGN KEY (raised_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE issue_attachments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  issue_id BIGINT UNSIGNED NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  original_name VARCHAR(190) NULL,
  size_bytes INT UNSIGNED NULL,
  FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE issue_comments (                         -- also serves as the 'timeline' (Dispute Filed -> Under Review -> Resolved)
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  issue_id BIGINT UNSIGNED NOT NULL,
  author_id BIGINT UNSIGNED NULL,
  kind ENUM('comment','status_change','system') NOT NULL DEFAULT 'comment',
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 12-month Defect Liability Period, auto-created on completion
CREATE TABLE dlp_records (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id BIGINT UNSIGNED NOT NULL UNIQUE,
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  status ENUM('active','expired','blocked') NOT NULL DEFAULT 'active',
  reminder_sent_at DATETIME NULL,
  FOREIGN KEY (project_id) REFERENCES projects(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE dlp_requests (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  request_code VARCHAR(30) NOT NULL UNIQUE,           -- 'DSP- 09397' style on DLP cards
  dlp_id BIGINT UNSIGNED NOT NULL,
  project_id BIGINT UNSIGNED NOT NULL,
  raised_by BIGINT UNSIGNED NOT NULL,
  reason VARCHAR(80) NOT NULL,                        -- Defective Panel / Inverter Issue / Wiring Problem / ...
  description TEXT NULL,
  status ENUM('raised','under_review','vendor_responded','resolved','rejected','escalated','fraud_denied') NOT NULL DEFAULT 'raised',
  vendor_deadline_at DATETIME NULL,                   -- '12:32 Hr Left' on vendor dashboard
  vendor_response TEXT NULL,
  vendor_responded_at DATETIME NULL,
  customer_confirmed TINYINT(1) NULL,
  escalated_at DATETIME NULL,
  admin_decision ENUM('genuine','fraudulent') NULL,
  admin_note VARCHAR(500) NULL,
  resolved_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_dlpreq_status (status, vendor_deadline_at),
  FOREIGN KEY (dlp_id) REFERENCES dlp_records(id),
  FOREIGN KEY (project_id) REFERENCES projects(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE dlp_attachments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  request_id BIGINT UNSIGNED NOT NULL,
  uploaded_by_role ENUM('customer','vendor','admin') NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  original_name VARCHAR(190) NULL,
  size_bytes INT UNSIGNED NULL,
  FOREIGN KEY (request_id) REFERENCES dlp_requests(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Admin-defined plans (proposal: Basic 4 / Standard 6 / Premium 9 visits, Rs/kWp/yr).
CREATE TABLE amc_plans (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,                          -- 'Premium Plan'
  visits_per_year TINYINT UNSIGNED NOT NULL,
  rate_per_kwp_year DECIMAL(10,2) NOT NULL DEFAULT 0,
  coverage JSON NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- NOTE: frontend AMC is BID-BASED (vendors bid monthly price / visits / coverage). Both models are supported:
--   plan_id set  -> bought from amc_plans;   bid_id set -> won via bidding (requirements.type = 'om').
CREATE TABLE amc_subscriptions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  contract_code VARCHAR(30) NOT NULL UNIQUE,          -- 'AMC-2025-0042'
  project_id BIGINT UNSIGNED NULL,
  requirement_id BIGINT UNSIGNED NULL,
  bid_id BIGINT UNSIGNED NULL,
  plan_id INT UNSIGNED NULL,
  customer_id BIGINT UNSIGNED NOT NULL,
  vendor_id BIGINT UNSIGNED NULL,
  site_name VARCHAR(160) NULL,
  total_visits TINYINT UNSIGNED NOT NULL,
  consumed_visits TINYINT UNSIGNED NOT NULL DEFAULT 0,
  coverage JSON NULL,
  total_cost DECIMAL(12,2) NOT NULL,
  monthly_price DECIMAL(12,2) NULL,
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  status ENUM('pending','active','expired','cancelled') NOT NULL DEFAULT 'active',   -- tabs: Active / Pending / Expired
  renewal_reminder_sent_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_amc_customer (customer_id, status),
  KEY idx_amc_vendor (vendor_id, status),
  FOREIGN KEY (customer_id) REFERENCES users(id),
  FOREIGN KEY (plan_id) REFERENCES amc_plans(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE amc_visits (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  subscription_id BIGINT UNSIGNED NOT NULL,
  visit_no TINYINT UNSIGNED NOT NULL,
  reason VARCHAR(80) NULL,                            -- Routine Maintenance / Panel Cleaning / Inverter Check ...
  scheduled_on DATE NULL,
  completed_on DATE NULL,
  status ENUM('scheduled','completed','missed','cancelled') NOT NULL DEFAULT 'scheduled',
  UNIQUE KEY uq_visit (subscription_id, visit_no),
  FOREIGN KEY (subscription_id) REFERENCES amc_subscriptions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE service_reports (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  visit_id BIGINT UNSIGNED NOT NULL,
  vendor_id BIGINT UNSIGNED NOT NULL,
  summary TEXT NULL,
  file_path VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (visit_id) REFERENCES amc_visits(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
