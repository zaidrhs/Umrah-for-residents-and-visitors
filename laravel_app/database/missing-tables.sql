-- عمرة المقيم والزائر - SQL احتياطي للجداول الخمسة
-- التشغيل: mysql -u USER -p DATABASE < laravel_app/database/missing-tables.sql

CREATE TABLE IF NOT EXISTS `programs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NULL,
  `description` TEXT NULL,
  `status` ENUM('active','inactive','hidden') NOT NULL DEFAULT 'active',
  `details` JSON NULL,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `programs_slug_unique` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `proxy_performers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NULL,
  `name` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(30) NOT NULL,
  `nationality` VARCHAR(100) NULL,
  `section` VARCHAR(255) NULL,
  `active` TINYINT(1) NOT NULL DEFAULT 1,
  `details` JSON NULL,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `proxy_performers_phone_unique` (`phone`),
  CONSTRAINT `proxy_performers_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `proxy_requests` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NULL,
  `performer_id` BIGINT UNSIGNED NULL,
  `program_id` BIGINT UNSIGNED NULL,
  `service` VARCHAR(255) NOT NULL DEFAULT 'عمرة بالإنابة',
  `status` VARCHAR(50) NOT NULL DEFAULT 'awaiting_payment',
  `price` DECIMAL(10,2) NULL,
  `details` JSON NULL,
  `execution_date` DATE NULL,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  PRIMARY KEY (`id`),
  KEY `proxy_requests_user_status_index` (`user_id`,`status`),
  KEY `proxy_requests_performer_status_index` (`performer_id`,`status`),
  CONSTRAINT `proxy_requests_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `proxy_requests_performer_id_foreign` FOREIGN KEY (`performer_id`) REFERENCES `proxy_performers` (`id`) ON DELETE SET NULL,
  CONSTRAINT `proxy_requests_program_id_foreign` FOREIGN KEY (`program_id`) REFERENCES `programs` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `permissions_log` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NULL,
  `admin_name` VARCHAR(255) NULL,
  `admin_role` VARCHAR(100) NULL,
  `action` VARCHAR(255) NOT NULL,
  `department` VARCHAR(100) NULL,
  `booking_id` BIGINT UNSIGNED NULL,
  `details` JSON NULL,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  PRIMARY KEY (`id`),
  KEY `permissions_log_user_created_at_index` (`user_id`,`created_at`),
  KEY `permissions_log_department_created_at_index` (`department`,`created_at`),
  CONSTRAINT `permissions_log_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `site_settings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `key` VARCHAR(255) NOT NULL,
  `value` TEXT NULL,
  `type` VARCHAR(50) NOT NULL DEFAULT 'text',
  `details` JSON NULL,
  `created_at` TIMESTAMP NULL,
  `updated_at` TIMESTAMP NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `site_settings_key_unique` (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
