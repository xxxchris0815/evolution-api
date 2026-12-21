import { proto } from 'baileys';

export type ScheduledMessageStatus = 'pending' | 'revealed' | 'cancelled';

export type ScheduledMessageMetadata = {
  status: ScheduledMessageStatus;
  revealKeyId?: string;
  scheduledTimestamp?: number;
};

const MESSAGE_UNSCHEDULE = proto.Message.ProtocolMessage.Type.MESSAGE_UNSCHEDULE;

/** Unix seconds. Accepts a Date, unix seconds, unix milliseconds, or an ISO-8601 string. */
export function toScheduledUnixSeconds(value: Date | number | string): number {
  if (value instanceof Date) {
    const seconds = Math.floor(value.getTime() / 1000);
    return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : 0;
  }

  if (typeof value === 'string' && value.trim() && Number.isNaN(Number(value))) {
    const parsed = Date.parse(value);
    if (Number.isNaN(parsed)) return 0;
    const seconds = Math.floor(parsed / 1000);
    return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : 0;
  }

  const numeric = Math.floor(Number(value));
  if (!Number.isSafeInteger(numeric) || numeric <= 0) return 0;
  // Values above 1e12 are milliseconds.
  return numeric > 1e12 ? Math.floor(numeric / 1000) : numeric;
}

export function isFutureSchedule(seconds: number, nowSeconds = Math.floor(Date.now() / 1000)): boolean {
  return seconds > nowSeconds;
}

export function getConditionalReveal(
  message?: proto.IMessage | null,
): proto.Message.IConditionalRevealMessage | undefined {
  return message?.conditionalRevealMessage ?? undefined;
}

export function isScheduledUnschedule(message?: proto.IMessage | null): boolean {
  return message?.protocolMessage?.type === MESSAGE_UNSCHEDULE;
}

export function scheduledMetadataFromMessage(
  message: proto.IMessage | null | undefined,
  status: ScheduledMessageStatus,
  scheduledTimestamp?: number,
): ScheduledMessageMetadata | undefined {
  const reveal = getConditionalReveal(message);
  if (!reveal && status === 'pending') return undefined;

  return {
    status,
    ...(reveal?.revealKeyId ? { revealKeyId: reveal.revealKeyId } : {}),
    ...(scheduledTimestamp ? { scheduledTimestamp } : {}),
  };
}

export function buildScheduledTextContent(text: string): { text: string } {
  return { text };
}

export function assertSchedulableMediaType(mediatype?: string): void {
  if (mediatype !== 'image' && mediatype !== 'video') {
    throw new Error('Only text, one image or one video can be scheduled');
  }
}
