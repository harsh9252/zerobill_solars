-- 012_b2b: b2b/ folder in the frontend (B2BMain, B2BPostFlow, B2BMyMarketplace, B2BBidsReceived ...).
-- B2C customers never see B2B; entry is the B2C/B2B toggle in VendorHeader for verified vendors only.
SET NAMES utf8mb4;

CREATE TABLE b2b_businesses (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  vendor_id BIGINT UNSIGNED NOT NULL UNIQUE,
  category ENUM('manufacturer','distributor','dealer') NOT NULL,   -- epc has no B2B tier in the proposal (confirm)
  registration_number VARCHAR(60) NULL,
  procurement_details TEXT NULL,
  status ENUM('pending','approved','rejected','suspended') NOT NULL DEFAULT 'pending',
  verified_by BIGINT UNSIGNED NULL,
  verified_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (vendor_id) REFERENCES vendors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE b2b_stores (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  business_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  city VARCHAR(80) NULL,
  state VARCHAR(80) NULL,
  address VARCHAR(255) NULL,
  FOREIGN KEY (business_id) REFERENCES b2b_businesses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Employees: Manufacturer and Distributor only, scoped to ONE store
CREATE TABLE b2b_users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  business_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL UNIQUE,
  store_id BIGINT UNSIGNED NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (business_id) REFERENCES b2b_businesses(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (store_id) REFERENCES b2b_stores(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE b2b_products (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  business_id BIGINT UNSIGNED NOT NULL,
  category VARCHAR(60) NOT NULL,                      -- Solar Panels, Inverter, Battery, Cabling, Windmill, Mounting Structure
  name VARCHAR(160) NOT NULL,
  specs VARCHAR(255) NULL,
  moq INT UNSIGNED NULL,
  unit_price DECIMAL(12,2) NULL,
  state VARCHAR(80) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (business_id) REFERENCES b2b_businesses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE b2b_inventory (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id BIGINT UNSIGNED NOT NULL,
  store_id BIGINT UNSIGNED NOT NULL,
  quantity INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_inv (product_id, store_id),
  FOREIGN KEY (product_id) REFERENCES b2b_products(id) ON DELETE CASCADE,
  FOREIGN KEY (store_id) REFERENCES b2b_stores(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Posted by Distributors/Dealers only (no direct buy). B2BPostFlow: product options + property options + items list.
CREATE TABLE b2b_requirements (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  business_id BIGINT UNSIGNED NOT NULL,
  posted_by BIGINT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(60) NULL,
  property_type VARCHAR(60) NULL,                     -- 'Residential Property' ... 'Agricultural Land'
  city VARCHAR(80) NULL,
  items JSON NOT NULL,                                -- [{product:'Inverter', qty:10}, ...]
  notes TEXT NULL,
  status ENUM('open','finalized','cancelled','expired') NOT NULL DEFAULT 'open',
  bidding_deadline DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_b2breq (status, city),
  FOREIGN KEY (business_id) REFERENCES b2b_businesses(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE b2b_bids (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  requirement_id BIGINT UNSIGNED NOT NULL,
  business_id BIGINT UNSIGNED NOT NULL,
  total_price DECIMAL(12,2) NOT NULL,
  delivery_days SMALLINT UNSIGNED NULL,
  notes TEXT NULL,
  status ENUM('pending','won','lost','withdrawn') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_b2bbid (requirement_id, business_id),
  FOREIGN KEY (requirement_id) REFERENCES b2b_requirements(id) ON DELETE CASCADE,
  FOREIGN KEY (business_id) REFERENCES b2b_businesses(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE b2b_orders (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(30) NOT NULL UNIQUE,
  requirement_id BIGINT UNSIGNED NOT NULL UNIQUE,
  bid_id BIGINT UNSIGNED NOT NULL,
  buyer_business_id BIGINT UNSIGNED NOT NULL,
  seller_business_id BIGINT UNSIGNED NOT NULL,
  total_amount DECIMAL(12,2) NOT NULL,
  status ENUM('in_progress','completed','cancelled','disputed') NOT NULL DEFAULT 'in_progress',
  cancel_reason VARCHAR(100) NULL,
  cancel_description VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  FOREIGN KEY (requirement_id) REFERENCES b2b_requirements(id),
  FOREIGN KEY (bid_id) REFERENCES b2b_bids(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Open Listing Board: type available/wanted; expires_at default now()+7 days (setting); no likes/comments
CREATE TABLE b2b_listings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  business_id BIGINT UNSIGNED NOT NULL,
  posted_by BIGINT UNSIGNED NOT NULL,
  listing_type ENUM('available','wanted') NOT NULL,
  title VARCHAR(160) NOT NULL,
  chips JSON NULL,                                    -- ['Solar Panels (500 Units)', '500W Mono PERC']
  city VARCHAR(80) NULL,
  description TEXT NULL,
  image_path VARCHAR(255) NULL,
  expires_at DATETIME NOT NULL,
  removed_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_listing (listing_type, expires_at, removed_at),
  FOREIGN KEY (business_id) REFERENCES b2b_businesses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE b2b_reports (                            -- B2BReportModal reasons
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  target_type ENUM('listing','requirement','order') NOT NULL,
  target_id BIGINT UNSIGNED NOT NULL,
  reporter_id BIGINT UNSIGNED NOT NULL,
  reason VARCHAR(80) NOT NULL,
  details VARCHAR(500) NULL,
  status ENUM('open','reviewed','dismissed') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
