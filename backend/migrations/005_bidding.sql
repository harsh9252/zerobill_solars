-- 005_bidding: VendorReviewOpportunity (bid form), VendorBidCard / ProjectSection (customer compare), AMC bids
SET NAMES utf8mb4;

CREATE TABLE bids (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  requirement_id BIGINT UNSIGNED NOT NULL,
  vendor_id BIGINT UNSIGNED NOT NULL,
  -- vendor statuses on screen: new (no bid yet) / pending / won / lost. Admin-verification states added.
  status ENUM('pending_verification','verified','rejected','shortlisted','won','lost','withdrawn') NOT NULL DEFAULT 'pending_verification',
  total_price DECIMAL(12,2) NOT NULL,                -- '₹2.72 L'
  subsidy_estimate DECIMAL(12,2) NULL,               -- '~₹78k subsidy est.'
  panel_brand VARCHAR(80) NULL,                      -- mandatory for type=new
  inverter_brand VARCHAR(80) NULL,                   -- mandatory for type=new
  cable_brand VARCHAR(80) NULL,                      -- mandatory for type=new
  battery_oem VARCHAR(80) NULL,                      -- mandatory only if requirement.includes_battery
  warranty_years TINYINT UNSIGNED NULL,              -- '25yr warranty'
  install_weeks TINYINT UNSIGNED NULL,               -- '3 week install'
  emi_available TINYINT(1) NOT NULL DEFAULT 0,       -- 'EMI available' chip
  payment_terms JSON NULL,                           -- Industrial: vendor-defined milestones [{title, percent}]
  notes TEXT NULL,
  -- AMC / O&M bid fields (AnnualMaintenance sampleBids + VendorReviewOpportunity myAmcBid)
  monthly_price DECIMAL(12,2) NULL,
  amc_months TINYINT UNSIGNED NULL,
  amc_visits TINYINT UNSIGNED NULL,
  amc_coverage JSON NULL,                            -- ['AC','Deep Cleaning','Filters']
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  verified_by BIGINT UNSIGNED NULL,
  verified_at DATETIME NULL,
  reject_reason VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_bid_vendor_req (requirement_id, vendor_id),   -- one bid per vendor per requirement, editable until deadline
  KEY idx_bid_status (requirement_id, status),
  KEY idx_bid_vendor (vendor_id, status),
  FOREIGN KEY (requirement_id) REFERENCES requirements(id) ON DELETE CASCADE,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE bid_items (                               -- optional line items (BOM) beyond the 4 mandatory brands
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bid_id BIGINT UNSIGNED NOT NULL,
  item_type VARCHAR(40) NOT NULL,
  brand VARCHAR(80) NULL,
  model VARCHAR(120) NULL,
  quantity DECIMAL(10,2) NULL,
  unit_price DECIMAL(12,2) NULL,
  FOREIGN KEY (bid_id) REFERENCES bids(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE bid_documents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bid_id BIGINT UNSIGNED NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  original_name VARCHAR(190) NULL,
  mime_type VARCHAR(80) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (bid_id) REFERENCES bids(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE bid_status_history (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bid_id BIGINT UNSIGNED NOT NULL,
  from_status VARCHAR(30) NULL,
  to_status VARCHAR(30) NOT NULL,
  remarks VARCHAR(500) NULL,
  actor_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (bid_id) REFERENCES bids(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Rs.200 (configurable) unlock: persists per customer + requirement. 'bidsUnlocked' in ProjectSection is local state today.
CREATE TABLE bid_unlocks (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  requirement_id BIGINT UNSIGNED NOT NULL,
  customer_id BIGINT UNSIGNED NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  payment_id BIGINT UNSIGNED NULL,                    -- FK added in 013
  unlocked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_unlock (requirement_id, customer_id),
  FOREIGN KEY (requirement_id) REFERENCES requirements(id) ON DELETE CASCADE,
  FOREIGN KEY (customer_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE shortlists (                              -- ADDITION: no shortlist UI in frontend yet
  requirement_id BIGINT UNSIGNED NOT NULL,
  bid_id BIGINT UNSIGNED NOT NULL,
  customer_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (requirement_id, bid_id),
  FOREIGN KEY (requirement_id) REFERENCES requirements(id) ON DELETE CASCADE,
  FOREIGN KEY (bid_id) REFERENCES bids(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE bid_info_requests (                       -- customer "ask more info" -> vendor answers
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  bid_id BIGINT UNSIGNED NOT NULL,
  customer_id BIGINT UNSIGNED NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NULL,
  answered_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (bid_id) REFERENCES bids(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Bookmark icon in VendorMyAccount saved list
CREATE TABLE saved_opportunities (
  vendor_id BIGINT UNSIGNED NOT NULL,
  requirement_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (vendor_id, requirement_id),
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE,
  FOREIGN KEY (requirement_id) REFERENCES requirements(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
