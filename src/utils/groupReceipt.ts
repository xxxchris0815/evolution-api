import { isJidGroup } from 'baileys';

export type GroupReceiptEvent = {
  key: {
    id?: string | null;
    remoteJid?: string | null;
    fromMe?: boolean | null;
  };
  receipt: {
    userJid?: string | null;
    receiptTimestamp?: number | { toNumber?: () => number } | null;
    readTimestamp?: number | { toNumber?: () => number } | null;
  };
};

/**
 * Group delivery/read receipts only arrive on `message-receipt.update`.
 * One-to-one receipts also come through `messages.update`.
 */
export function buildGroupReceiptUpdate(event: GroupReceiptEvent, instanceId: string) {
  if (!isJidGroup(event.key.remoteJid)) {
    return null;
  }

  return {
    keyId: event.key.id,
    remoteJid: event.key.remoteJid,
    fromMe: event.key.fromMe,
    participant: event.receipt.userJid,
    status: event.receipt.receiptTimestamp != null ? 'DELIVERY_ACK' : 'READ',
    instanceId,
  };
}
