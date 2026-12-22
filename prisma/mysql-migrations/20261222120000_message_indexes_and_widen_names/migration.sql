-- Additive, safe for an existing MySQL database.
-- Widening VARCHAR(100) to TEXT does not drop data.

-- AlterTable
ALTER TABLE `Chat` MODIFY `name` TEXT NULL;

-- AlterTable
ALTER TABLE `Contact` MODIFY `pushName` TEXT NULL;

-- AlterTable
ALTER TABLE `Message` MODIFY `pushName` TEXT NULL;

-- CreateIndex
CREATE INDEX `Message_instanceId_chatwootMessageId_idx` ON `Message`(`instanceId`, `chatwootMessageId`);
