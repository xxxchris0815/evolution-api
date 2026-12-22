-- Additive nullable SHA-256 content hash for S3 media deduplication.
-- Safe on an existing MySQL database: no backfill, no data rewrite.
-- Existing Media rows keep working with a NULL contentHash.

-- AlterTable
ALTER TABLE `Media` ADD COLUMN `contentHash` VARCHAR(64) NULL;

-- CreateIndex
CREATE INDEX `Media_contentHash_idx` ON `Media`(`contentHash`);
