-- Additive, safe for an existing production PostgreSQL database.
-- Widening VARCHAR(100) to TEXT does not rewrite or drop data.
-- Indexes use IF NOT EXISTS so a retry after a partial apply is safe.
-- Prisma migrate deploy wraps this file in a transaction, so indexes are
-- created without CONCURRENTLY.

-- AlterTable
ALTER TABLE "Chat" ALTER COLUMN "name" TYPE TEXT;

-- AlterTable
ALTER TABLE "Contact" ALTER COLUMN "pushName" TYPE TEXT;

-- AlterTable
ALTER TABLE "Message" ALTER COLUMN "pushName" TYPE TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Message_instanceId_chatwootMessageId_idx" ON "Message"("instanceId", "chatwootMessageId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Message_instanceId_keyId_idx" ON "Message"("instanceId", (("key"->>'id')));

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Message_instanceId_remoteJid_idx" ON "Message"("instanceId", (("key"->>'remoteJid')));

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Message_instanceId_keyIdPath_idx" ON "Message"("instanceId", ("key" #> '{id}'));

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Message_instanceId_keyRemoteJidPath_idx" ON "Message"("instanceId", ("key" #> '{remoteJid}'));

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Message_instanceId_keyRemoteJidAltPath_idx" ON "Message"("instanceId", ("key" #> '{remoteJidAlt}'));
