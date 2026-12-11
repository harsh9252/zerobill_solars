-- 006_project: finalized requirement -> project. Completion OTP is 4 digits in the UI (OTP_LENGTH = 4).
SET NAMES utf8mb4;

CREATE TABLE project_code_counters (
  year SMALLINT UNSIGNED PRIMARY KEY,
  last_seq INT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE projects (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_code VARCHAR(30) NOT NULL UNIQUE,
  requirement_id BIGINT UNSIGNED NOT NULL UNIQUE,     -- UNIQUE = a requirement can never finalize twice
  bid_id BIGINT UNSIGNED NOT NULL,
  customer_id BIGINT UNSIGNED NOT NULL,
  vendor_id BIGINT UNSIGNED NOT NULL,
  type ENUM('new','om') NOT NULL DEFAULT 'new',
  title VARCHAR(160) NOT NULL,
  property_type ENUM('residential','commercial','industrial') NOT NULL,
  capacity_kw DECIMAL(10,2) NULL,
  total_amount DECIMAL(12,2) NOT NULL,
  system_type ENUM('on_grid','off_grid','hybrid') NULL,   -- 'On-Grid Solar' on completed project
  status ENUM('awaiting_start','in_progress','completion_requested','completed','cancelled','disputed') NOT NULL DEFAULT 'awaiting_start',
  progress_pct TINYINT UNSIGNED NOT NULL DEFAULT 0,
  scheduled_start DATE NULL,
  started_at DATETIME NULL,
  completed_at DATETIME NULL,
  cancelled_at DATETIME NULL,
  cancelled_by ENUM('customer','vendor','admin') NULL,
  cancel_reason VARCHAR(100) NULL,
  cancel_description VARCHAR(500) NULL,
  finalized_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_proj_customer (customer_id, status),
  KEY idx_proj_vendor (vendor_id, status),
  FOREIGN KEY (requirement_id) REFERENCES requirements(id),
  FOREIGN KEY (bid_id) REFERENCES bids(id),
  FOREIGN KEY (customer_id) REFERENCES users(id),
  FOREIGN KEY (vendor_id) REFERENCES vendors(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE project_agreements (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id BIGINT UNSIGNED NOT NULL,
  version TINYINT UNSIGNED NOT NULL DEFAULT 1,
  terms_snapshot JSON NOT NULL,                       -- bid + requirement + milestone snapshot at finalize time
  file_path VARCHAR(255) NULL,                        -- generated PDF (pdfkit)
  accepted_by_customer_at DATETIME NULL,
  accepted_by_vendor_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_agr (project_id, version),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Execution milestones shown in the project timeline (Advance, Material Delivery, Installation Complete, Final approval)
CREATE TABLE project_milestones (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id BIGINT UNSIGNED NOT NULL,
  seq TINYINT UNSIGNED NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(255) NULL,
  percent DECIMAL(5,2) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  is_final TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('upcoming','due','paid','verified','completed') NOT NULL DEFAULT 'upcoming',
  due_on DATE NULL,
  completed_at DATETIME NULL,
  UNIQUE KEY uq_pm (project_id, seq),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE project_updates (                        -- vendor progress posts with photos/docs
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id BIGINT UNSIGNED NOT NULL,
  author_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NULL,
  progress_pct TINYINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_pu (project_id, created_at),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Shared docs (Solar Warranty / Installation Photos / Inverter Warranty / Other), update photos, completion docs
CREATE TABLE project_documents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id BIGINT UNSIGNED NOT NULL,
  update_id BIGINT UNSIGNED NULL,
  doc_type VARCHAR(60) NOT NULL,                      -- warranty, installation_photo, invoice, agreement, completion, other
  title VARCHAR(160) NULL,
  file_path VARCHAR(255) NOT NULL,
  original_name VARCHAR(190) NULL,
  mime_type VARCHAR(80) NULL,
  uploaded_by BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_pd (project_id, doc_type),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (update_id) REFERENCES project_updates(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE project_status_history (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id BIGINT UNSIGNED NOT NULL,
  from_status VARCHAR(30) NULL,
  to_status VARCHAR(30) NOT NULL,
  remarks VARCHAR(500) NULL,
  actor_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE vendor_reassignments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id BIGINT UNSIGNED NOT NULL,
  from_vendor_id BIGINT UNSIGNED NOT NULL,
  to_vendor_id BIGINT UNSIGNED NULL,
  reason ENUM('vendor_cancelled','no_response','failed','admin_decision') NOT NULL,
  mode ENUM('manual','auto') NOT NULL DEFAULT 'manual',
  remarks VARCHAR(500) NULL,
  actor_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Completion handover OTP: stored hashed, expiry + attempt limit, single use
CREATE TABLE completion_otps (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id BIGINT UNSIGNED NOT NULL,
  code_hash VARCHAR(100) NOT NULL,
  expires_at DATETIME NOT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  max_attempts TINYINT UNSIGNED NOT NULL DEFAULT 5,
  verified_at DATETIME NULL,
  invalidated_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_co (project_id, created_at),
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
