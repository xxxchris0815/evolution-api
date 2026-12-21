import { randomBytes } from 'crypto';

const DEFAULT_TTL_MS = 5 * 60 * 1000;
const DEFAULT_MAX_SIZE = 5000;

/**
 * In-memory ids of WhatsApp messages that Evolution itself just sent for Chatwoot.
 * Registered synchronously before Baileys `sendMessage`, so the matching
 * `messages.upsert` echo can be ignored before Prisma has `chatwootMessageId`.
 */
export class OutboundIntegrationIds {
  private readonly ids = new Map<string, number>();

  constructor(
    private readonly ttlMs = DEFAULT_TTL_MS,
    private readonly maxSize = DEFAULT_MAX_SIZE,
  ) {}

  get size(): number {
    return this.ids.size;
  }

  register(id: string, now = Date.now()): void {
    if (!id) return;
    this.evictExpired(now);
    if (this.ids.has(id)) {
      this.ids.delete(id);
    }
    while (this.ids.size >= this.maxSize) {
      const oldest = this.ids.keys().next().value as string | undefined;
      if (!oldest) break;
      this.ids.delete(oldest);
    }
    this.ids.set(id, now + this.ttlMs);
  }

  has(id?: string | null, now = Date.now()): boolean {
    if (!id) return false;
    const expiresAt = this.ids.get(id);
    if (!expiresAt) return false;
    if (expiresAt <= now) {
      this.ids.delete(id);
      return false;
    }
    return true;
  }

  clear(): void {
    this.ids.clear();
  }

  private evictExpired(now: number): void {
    for (const [id, expiresAt] of this.ids) {
      if (expiresAt <= now) this.ids.delete(id);
    }
  }
}

export const outboundIntegrationIds = new OutboundIntegrationIds();

/** Baileys accepts a caller-supplied stanza id. 32 hex chars, unique per send. */
export function createWhatsAppMessageId(): string {
  return randomBytes(16).toString('hex').toUpperCase();
}

/**
 * `true` when this upsert should be copied into Chatwoot.
 * Ids registered for a Chatwoot-originated send return `false` (echo).
 */
export function shouldForwardUpsertToChatwoot(messageId?: string | null): boolean {
  if (messageId && outboundIntegrationIds.has(messageId)) {
    return false;
  }
  return true;
}

export function isWaIdSource(sourceId?: string | null): boolean {
  return typeof sourceId === 'string' && sourceId.substring(0, 5) === 'WAID:';
}

/** Chatwoot echoes WhatsApp-originated messages with a WAID source id. */
export function isChatwootEchoWebhook(body: any): boolean {
  return isWaIdSource(body?.source_id) || isWaIdSource(body?.conversation?.messages?.[0]?.source_id);
}

/** Defense in depth: the row was already linked to a Chatwoot message. */
export function shouldSkipFromMeDuplicate(fromMe: boolean, chatwootMessageId?: number | string | null): boolean {
  return fromMe === true && chatwootMessageId != null;
}
