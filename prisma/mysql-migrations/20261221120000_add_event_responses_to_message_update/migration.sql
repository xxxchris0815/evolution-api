-- Store aggregated WhatsApp Event RSVPs alongside poll vote updates
ALTER TABLE `MessageUpdate` ADD COLUMN `eventResponses` JSON NULL;
