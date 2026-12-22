-- Additive nullable SHA-256 content hash for S3 media deduplication.
-- Safe on an existing production PostgreSQL database: no backfill, no data rewrite.
-- Existing Media rows keep working with a NULL contentHash.

-- AlterTable
ALTER TABLE "Media" ADD COLUMN "contentHash" VARCHAR(64);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Media_contentHash_idx" ON "Media"("contentHash");
