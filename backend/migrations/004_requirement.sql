-- 004_requirement: PostRequirement.jsx (5 steps) + proposal Path B + O&M requirements
SET NAMES utf8mb4;

CREATE TABLE requirements (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  requirement_code VARCHAR(30) NULL UNIQUE,          -- human code e.g. REQ-1024 (VendorProjectDetails shows "REQ-1024")
  type ENUM('new','om') NOT NULL DEFAULT 'new',      -- om = standalone O&M / AMC bidding (AnnualMaintenance "Post Contract")
  customer_id BIGINT UNSIGNED NOT NULL,
  project_id BIGINT UNSIGNED NULL,                   -- for type=om: existing project; FK added in 013
  title VARCHAR(160) NOT NULL,                       -- projectTitle
  property_type ENUM('residential','commercial','industrial') NOT NULL DEFAULT 'residential',
  solution_types JSON NOT NULL,                      -- rooftop-solar, solar-heater, solar-pump, wind-turbine, bos, battery-storage, solar-battery
  includes_battery TINYINT(1) NOT NULL DEFAULT 0,    -- derived from solution_types; drives mandatory battery OEM in bids
  capacity_path ENUM('A','B') NOT NULL DEFAULT 'A',  -- A = capacityKnown 'yes'; B = 'no' (ZBE estimates)
  capacity_kw DECIMAL(10,2) NULL,
  location_text VARCHAR(255) NOT NULL,               -- 'location' field (free text today)
  city VARCHAR(80) NULL,                             -- needed for eligibility; frontend only sends free text => ADDITION
  state VARCHAR(80) NULL,
  pincode CHAR(6) NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  notes TEXT NULL,                                   -- additionalNotes
  -- fields in the proposal but NOT in the current frontend (ADDITIONS, all optional):
  resco_ppa ENUM('none','resco','ppa') NOT NULL DEFAULT 'none',
  wants_financing TINYINT(1) NOT NULL DEFAULT 0,
  search_radius_km SMALLINT UNSIGNED NULL,
  timeline VARCHAR(60) NULL,
  system_type ENUM('on_grid','off_grid','hybrid') NULL,
  -- status: draft | submitted | under_review | approved (published) | bidding | finalized | cancelled | rejected
  status ENUM('draft','submitted','under_review','approved','bidding','finalized','cancelled','rejected') NOT NULL DEFAULT 'submitted',
  bidding_deadline DATETIME NULL,
  approved_by BIGINT UNSIGNED NULL,
  approved_at DATETIME NULL,
  cancel_reason VARCHAR(500) NULL,
  cancelled_at DATETIME NULL,
  duplicated_from BIGINT UNSIGNED NULL,
  -- O&M / AMC specifics (AnnualMaintenance post flow: duration 6M/1Y/2Y/3Y)
  amc_duration_months TINYINT UNSIGNED NULL,
  deleted_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_req_customer (customer_id, status),
  KEY idx_req_status (status, bidding_deadline),
  KEY idx_req_loc (property_type, state, city),
  FOREIGN KEY (customer_id) REFERENCES users(id),
  FOREIGN KEY (duplicated_from) REFERENCES requirements(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Step 4 "photographs" (min 1; jpg/png/pdf <= 10MB) and Path-B electricity bills
CREATE TABLE requirement_files (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  requirement_id BIGINT UNSIGNED NOT NULL,
  file_kind ENUM('photo','electricity_bill','other') NOT NULL DEFAULT 'photo',
  file_path VARCHAR(255) NOT NULL,
  original_name VARCHAR(190) NULL,
  mime_type VARCHAR(80) NULL,
  size_bytes INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_reqfile (requirement_id),
  FOREIGN KEY (requirement_id) REFERENCES requirements(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Powers the customer timeline ("Requirement Submitted / Admin Review / Capacity Recommended ...")
CREATE TABLE requirement_status_history (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  requirement_id BIGINT UNSIGNED NOT NULL,
  from_status VARCHAR(30) NULL,
  to_status VARCHAR(30) NOT NULL,
  title VARCHAR(120) NULL,
  description VARCHAR(500) NULL,
  actor_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_rsh (requirement_id, created_at),
  FOREIGN KEY (requirement_id) REFERENCES requirements(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE requirement_notes (                      -- admin <-> customer discussion log (internal flag)
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  requirement_id BIGINT UNSIGNED NOT NULL,
  author_id BIGINT UNSIGNED NOT NULL,
  note TEXT NOT NULL,
  is_internal TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (requirement_id) REFERENCES requirements(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Path B ("Capacity known? No"): ZBE recommends capacity for a configurable fee
CREATE TABLE capacity_estimations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  requirement_id BIGINT UNSIGNED NOT NULL UNIQUE,
  fee_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  payment_id BIGINT UNSIGNED NULL,                    -- FK added in 013
  status ENUM('requested','paid','estimated') NOT NULL DEFAULT 'requested',
  avg_monthly_bill DECIMAL(12,2) NULL,
  avg_monthly_units DECIMAL(10,2) NULL,
  recommended_kw DECIMAL(10,2) NULL,
  recommendation_note VARCHAR(500) NULL,
  estimated_by BIGINT UNSIGNED NULL,
  estimated_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (requirement_id) REFERENCES requirements(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Materialised on admin approval so opportunity feed + bid permission checks are one indexed lookup
CREATE TABLE requirement_vendor_eligibility (
  requirement_id BIGINT UNSIGNED NOT NULL,
  vendor_id BIGINT UNSIGNED NOT NULL,
  notified_at DATETIME NULL,
  viewed_at DATETIME NULL,
  PRIMARY KEY (requirement_id, vendor_id),
  KEY idx_elig_vendor (vendor_id),
  FOREIGN KEY (requirement_id) REFERENCES requirements(id) ON DELETE CASCADE,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- "Report" modal on VendorReviewOpportunity (Fake / spam project, Incorrect details ...)
CREATE TABLE requirement_reports (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  requirement_id BIGINT UNSIGNED NOT NULL,
  reporter_id BIGINT UNSIGNED NOT NULL,
  reason VARCHAR(80) NOT NULL,
  details VARCHAR(500) NULL,
  status ENUM('open','reviewed','dismissed') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (requirement_id) REFERENCES requirements(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
