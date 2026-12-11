-- 003_vendor: onboarding flow = SelectVendorRole -> AddDetailsCompany -> BankAccountDetails -> BusinessKycDocs
SET NAMES utf8mb4;

CREATE TABLE vendors (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  vendor_type ENUM('manufacturer','distributor','dealer','epc') NOT NULL,  -- SelectVendorRole.jsx ids
  company_name VARCHAR(160) NOT NULL,
  gst_number CHAR(15) NULL,
  pan_number CHAR(10) NULL,
  business_email VARCHAR(190) NULL,
  address VARCHAR(255) NULL,
  city VARCHAR(80) NULL,
  state VARCHAR(80) NULL,
  pincode CHAR(6) NULL,
  logo_path VARCHAR(255) NULL,
  initials VARCHAR(4) NULL,                    -- "SG" avatar used in bid cards
  about TEXT NULL,
  services_offered JSON NULL,                  -- VendorMyAccount "Services Offered"
  experience_years TINYINT UNSIGNED NOT NULL DEFAULT 0,
  projects_completed INT UNSIGNED NOT NULL DEFAULT 0,
  kyc_status ENUM('draft','submitted','under_review','correction_requested','approved','rejected','suspended') NOT NULL DEFAULT 'draft',
  kyc_remarks VARCHAR(500) NULL,
  kyc_submitted_at DATETIME NULL,
  verified_at DATETIME NULL,
  verified_by BIGINT UNSIGNED NULL,
  b2b_enabled TINYINT(1) NOT NULL DEFAULT 0,   -- header B2C/B2B toggle allowed (verified vendors only)
  rating_avg DECIMAL(3,2) NOT NULL DEFAULT 0,
  rating_count INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_vendors_kyc (kyc_status),
  KEY idx_vendors_loc (state, city),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- gst / pan / brand_logo / work_photo / certification / other  (merges proposal's vendor_gallery + vendor_certifications)
CREATE TABLE vendor_kyc_documents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  vendor_id BIGINT UNSIGNED NOT NULL,
  doc_type ENUM('gst','pan','brand_logo','work_photo','certification','other','logo','project_image','business_proof','security_cheque') NOT NULL,
  title VARCHAR(160) NULL,
  file_path VARCHAR(255) NOT NULL,
  original_name VARCHAR(190) NULL,
  mime_type VARCHAR(80) NULL,
  size_bytes INT UNSIGNED NULL,
  review_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  review_remarks VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_kyc_vendor (vendor_id, doc_type),
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE vendor_kyc_history (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  vendor_id BIGINT UNSIGNED NOT NULL,
  from_status VARCHAR(30) NULL,
  to_status VARCHAR(30) NOT NULL,
  remarks VARCHAR(500) NULL,
  changed_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE vendor_brands (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  vendor_id BIGINT UNSIGNED NOT NULL,
  brand_type ENUM('panel','inverter','cable','battery','other') NOT NULL,
  brand_name VARCHAR(80) NOT NULL,
  UNIQUE KEY uq_vendor_brand (vendor_id, brand_type, brand_name),
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Drives the eligibility engine: Residential = same city; Commercial = same state; Industrial = multi-state
CREATE TABLE vendor_service_areas (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  vendor_id BIGINT UNSIGNED NOT NULL,
  state VARCHAR(80) NOT NULL,
  city VARCHAR(80) NULL,                       -- NULL = whole state
  district VARCHAR(80) NULL,
  pincode CHAR(6) NULL,
  radius_km SMALLINT UNSIGNED NULL,
  min_kw DECIMAL(10,2) NULL,
  max_kw DECIMAL(10,2) NULL,
  offers_financing TINYINT(1) NOT NULL DEFAULT 0,
  KEY idx_area_state_city (state, city),
  KEY idx_area_vendor (vendor_id),
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- VendorMyAccount shows a list + "Add New Account" => several accounts allowed
CREATE TABLE vendor_bank_accounts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  vendor_id BIGINT UNSIGNED NOT NULL,
  account_number VARCHAR(18) NOT NULL,         -- 9-18 digits (BankAccountDetails.jsx). Mask in API responses.
  account_holder VARCHAR(120) NOT NULL,
  ifsc CHAR(11) NOT NULL,
  bank_name VARCHAR(120) NOT NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  verified_at DATETIME NULL,
  deleted_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_bank_vendor (vendor_id),
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE security_cheques (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  vendor_id BIGINT UNSIGNED NOT NULL,
  cheque_number VARCHAR(20) NOT NULL,
  bank_name VARCHAR(120) NULL,
  amount DECIMAL(12,2) NULL,
  file_path VARCHAR(255) NULL,
  status ENUM('received','cleared','returned') NOT NULL DEFAULT 'received',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE vendor_wallets (
  vendor_id BIGINT UNSIGNED PRIMARY KEY,
  balance DECIMAL(12,2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Append-only ledger. Never UPDATE or DELETE rows.
CREATE TABLE wallet_transactions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  vendor_id BIGINT UNSIGNED NOT NULL,
  direction ENUM('credit','debit') NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  balance_after DECIMAL(12,2) NOT NULL,
  ref_type VARCHAR(40) NOT NULL,               -- settlement, fee, refund, adjustment
  ref_id BIGINT UNSIGNED NULL,
  project_code VARCHAR(30) NULL,
  note VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_wt_vendor (vendor_id, created_at),
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE vendor_performance (
  vendor_id BIGINT UNSIGNED PRIMARY KEY,
  ranking_score DECIMAL(6,2) NOT NULL DEFAULT 0,   -- used for visibility/sorting; never mixed with ads
  completed_projects INT UNSIGNED NOT NULL DEFAULT 0,
  cancelled_projects INT UNSIGNED NOT NULL DEFAULT 0,
  avg_response_hours DECIMAL(6,2) NULL,
  on_time_pct DECIMAL(5,2) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
