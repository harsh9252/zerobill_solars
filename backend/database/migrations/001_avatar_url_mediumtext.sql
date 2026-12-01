-- Run this migration on existing database to support base64 avatar images
ALTER TABLE `user_profiles` MODIFY COLUMN `avatar_url` MEDIUMTEXT NULL;
