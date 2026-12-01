-- ZeroBills Solar Database Schema

CREATE DATABASE IF NOT EXISTS `zerobill_solar` 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE `zerobill_solar`;

-- Users Table
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `phone_number` VARCHAR(15) UNIQUE NULL,
  `email` VARCHAR(191) UNIQUE NULL,
  `password_hash` VARCHAR(255) NULL,
  `role` ENUM('customer', 'vendor', 'admin') DEFAULT 'customer',
  `profile_type` ENUM('individual', 'company') DEFAULT 'individual',
  `status` ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
  `is_phone_verified` BOOLEAN DEFAULT FALSE,
  `is_email_verified` BOOLEAN DEFAULT FALSE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_phone` (`phone_number`),
  INDEX `idx_email` (`email`),
  INDEX `idx_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- User Profiles Table (Details for Individual / Company)
CREATE TABLE IF NOT EXISTS `user_profiles` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `full_name` VARCHAR(150) NULL,
  `company_name` VARCHAR(200) NULL,
  `contact_person` VARCHAR(150) NULL,
  `gst_number` VARCHAR(20) NULL,
  `pan_number` VARCHAR(20) NULL,
  `address` TEXT NULL,
  `city` VARCHAR(100) NULL,
  `state` VARCHAR(100) NULL,
  `pincode` VARCHAR(10) NULL,
  `avatar_url` MEDIUMTEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_profiles_user` 
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) 
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Customer Requirements / Projects Table
CREATE TABLE IF NOT EXISTS `customer_requirements` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `project_code` VARCHAR(30) UNIQUE NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `project_title` VARCHAR(255) NOT NULL,
  `property_type` ENUM('residential', 'commercial', 'industrial') DEFAULT 'residential',
  `solution_type` JSON NULL,
  `capacity` VARCHAR(50) NULL,
  `capacity_known` ENUM('yes', 'no') DEFAULT 'yes',
  `location` VARCHAR(255) NOT NULL,
  `additional_notes` TEXT NULL,
  `site_photos` JSON NULL,
  `status` VARCHAR(50) DEFAULT 'Under Review',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bank Account Details Table
CREATE TABLE IF NOT EXISTS `user_bank_accounts` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `account_holder_name` VARCHAR(150) NOT NULL,
  `account_number` VARCHAR(50) NOT NULL,
  `ifsc_code` VARCHAR(20) NOT NULL,
  `bank_name` VARCHAR(150) NOT NULL,
  `branch_name` VARCHAR(150) NULL,
  `is_primary` BOOLEAN DEFAULT TRUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_bank_user` 
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) 
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Refresh Tokens / Active Sessions Table
CREATE TABLE IF NOT EXISTS `user_sessions` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT UNSIGNED NOT NULL,
  `token` VARCHAR(500) NOT NULL,
  `ip_address` VARCHAR(45) NULL,
  `user_agent` TEXT NULL,
  `expires_at` TIMESTAMP NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_token` (`token`(255)),
  CONSTRAINT `fk_sessions_user` 
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) 
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- OTP Verifications Table (for Phone / Email OTP authentication)
CREATE TABLE IF NOT EXISTS `otp_verifications` (
  `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  `phone_number` VARCHAR(15) NULL,
  `email` VARCHAR(191) NULL,
  `otp_code` VARCHAR(10) NOT NULL,
  `purpose` ENUM('login', 'registration', 'reset_password') DEFAULT 'login',
  `is_used` BOOLEAN DEFAULT FALSE,
  `expires_at` TIMESTAMP NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_phone_otp` (`phone_number`, `otp_code`),
  INDEX `idx_email_otp` (`email`, `otp_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
