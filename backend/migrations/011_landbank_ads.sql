-- 011_landbank_ads: NOT in the frontend. Whole module is an ADDITION (screens must be created).
SET NAMES utf8mb4;

CREATE TABLE land_parcels (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  developer_user_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  park_size_acres DECIMAL(10,2) NULL,
  state VARCHAR(80) NOT NULL,
  city VARCHAR(80) NOT NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  capacity_total_kw DECIMAL(12,2) NULL,
  capacity_booked_kw DECIMAL(12,2) NOT NULL DEFAULT 0,
  developer_name VARCHAR(160) NOT NULL,
  developer_contact VARCHAR(190) NOT NULL,            -- MASKED by the API until land_access_payments row exists
  status ENUM('pending','approved','rejected','inactive') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_parcel_loc (state, city, status),
  FOREIGN KEY (developer_user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE land_interests (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  parcel_id BIGINT UNSIGNED NOT NULL,
  customer_id BIGINT UNSIGNED NOT NULL,
  message VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_interest (parcel_id, customer_id),
  FOREIGN KEY (parcel_id) REFERENCES land_parcels(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE land_access_payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  parcel_id BIGINT UNSIGNED NOT NULL,
  customer_id BIGINT UNSIGNED NOT NULL,
  payment_id BIGINT UNSIGNED NULL,
  amount DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_access (parcel_id, customer_id),
  FOREIGN KEY (parcel_id) REFERENCES land_parcels(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE ad_slots (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  placement VARCHAR(60) NOT NULL,
  price_per_day DECIMAL(12,2) NOT NULL DEFAULT 0,
  rules JSON NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE ad_campaigns (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slot_id INT UNSIGNED NOT NULL,
  buyer_user_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  image_path VARCHAR(255) NULL,
  target_url VARCHAR(255) NULL,
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  amount DECIMAL(12,2) NOT NULL DEFAULT 0,
  payment_id BIGINT UNSIGNED NULL,
  status ENUM('pending','active','paused','ended','rejected') NOT NULL DEFAULT 'pending',
  impressions INT UNSIGNED NOT NULL DEFAULT 0,
  clicks INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (slot_id) REFERENCES ad_slots(id),
  FOREIGN KEY (buyer_user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
