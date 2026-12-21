-- Additive nullable WhatsApp username on contacts. Safe on an existing database.
ALTER TABLE `Contact` ADD COLUMN `username` VARCHAR(100) NULL;
