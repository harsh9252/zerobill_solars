-- 002_admin_config: everything the Admin panel edits (fees, milestones, banners, master data, audit)
SET NAMES utf8mb4;

CREATE TABLE platform_settings (
  setting_key VARCHAR(80) PRIMARY KEY,
  setting_value VARCHAR(500) NOT NULL,
  value_type ENUM('number','string','boolean','json') NOT NULL DEFAULT 'string',
  group_name VARCHAR(40) NOT NULL DEFAULT 'general',
  description VARCHAR(255) NULL,
  is_public TINYINT(1) NOT NULL DEFAULT 0,    -- exposed by GET /public/settings (fees shown on UI)
  updated_by BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_id BIGINT UNSIGNED NULL,
  actor_role VARCHAR(40) NULL,
  action VARCHAR(80) NOT NULL,                -- e.g. settings.update, vendor.kyc.approve
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(60) NULL,
  old_value JSON NULL,
  new_value JSON NULL,
  ip VARCHAR(45) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_entity (entity_type, entity_id),
  KEY idx_audit_actor (actor_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Milestones. Residential 50/40/5/5 (matches VendorProjectDetails.jsx milestoneList).
CREATE TABLE milestone_templates (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  property_type ENUM('residential','commercial','industrial') NOT NULL,
  min_kw DECIMAL(10,2) NULL,
  max_kw DECIMAL(10,2) NULL,                  -- NULL = no upper limit
  is_vendor_defined TINYINT(1) NOT NULL DEFAULT 0,   -- Industrial: terms come from the bid
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE milestone_template_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  template_id INT UNSIGNED NOT NULL,
  seq TINYINT UNSIGNED NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(255) NULL,
  percent DECIMAL(5,2) NOT NULL,
  is_final TINYINT(1) NOT NULL DEFAULT 0,     -- released after customer OTP handover
  UNIQUE KEY uq_tpl_seq (template_id, seq),
  FOREIGN KEY (template_id) REFERENCES milestone_templates(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Dropdown / master data used by forms (solution types, panel brands, warranty options, dispute reasons ...)
CREATE TABLE master_categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category VARCHAR(60) NOT NULL,              -- solution_type, panel_brand, inverter_brand, cable_brand, battery_oem, warranty, install_time, dlp_reason, dispute_reason, report_reason, b2b_product, amc_duration ...
  code VARCHAR(80) NOT NULL,
  label VARCHAR(160) NOT NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  UNIQUE KEY uq_master (category, code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE banners (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  placement VARCHAR(40) NOT NULL,             -- subsidy, home, requirement ...
  title VARCHAR(160) NULL,
  body TEXT NULL,
  image_path VARCHAR(255) NULL,
  link_url VARCHAR(255) NULL,
  audience ENUM('all','customer','vendor') NOT NULL DEFAULT 'all',
  is_dismissible TINYINT(1) NOT NULL DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  starts_at DATETIME NULL,
  ends_at DATETIME NULL,
  updated_by BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE learn_more_content (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  system_type ENUM('on_grid','off_grid','hybrid') NOT NULL UNIQUE,
  title VARCHAR(160) NOT NULL,
  body TEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Static pages edited by admin (Terms & Conditions, Help & Support text, Contact Us subjects)
CREATE TABLE cms_pages (
  slug VARCHAR(60) PRIMARY KEY,               -- terms, privacy, help
  title VARCHAR(160) NOT NULL,
  body MEDIUMTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ContactUs.jsx / HelpSupport.jsx
CREATE TABLE support_tickets (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  subject VARCHAR(160) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('open','in_progress','closed') NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
