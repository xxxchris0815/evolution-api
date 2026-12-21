import { isUsernameKey, normalizeUsername, validateUsername } from 'baileys';

const JID_MARKERS = ['@s.whatsapp.net', '@lid', '@g.us', '@broadcast', '@newsletter'];

/** True when the value is a WhatsApp username rather than a phone number or JID. */
export function looksLikeWhatsAppUsername(value: string | undefined | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (JID_MARKERS.some((marker) => trimmed.includes(marker))) return false;

  const username = normalizeUsername(trimmed);
  if (!username || /^\d+$/.test(username)) return false;
  return validateUsername(username) === undefined;
}

export function normalizeWhatsAppUsername(value: string): string {
  return normalizeUsername(value.trim());
}

export function assertWhatsAppUsername(value: string): string {
  const username = normalizeWhatsAppUsername(value);
  const reason = validateUsername(username);
  if (reason) {
    throw new Error(`Invalid WhatsApp username: ${reason}`);
  }
  return username;
}

export function assertWhatsAppUsernameKey(key: string): string {
  if (!isUsernameKey(key)) {
    throw new Error('Invalid username key, expected 4 digits or 6 uppercase letters and digits');
  }
  return key;
}

/**
 * Contact username from a Baileys contact or contacts.update payload.
 * `undefined` means the field was omitted; `null` means the username was removed.
 */
export function contactUsername(contact: { username?: string | null }): string | null | undefined {
  if (!Object.prototype.hasOwnProperty.call(contact, 'username')) return undefined;
  if (contact.username === undefined || contact.username === null || contact.username === '') return null;
  return normalizeUsername(contact.username);
}

export function usernamesFromMessageKey(key?: {
  remoteJid?: string | null;
  remoteJidAlt?: string | null;
  remoteJidUsername?: string | null;
  participant?: string | null;
  participantAlt?: string | null;
  participantUsername?: string | null;
}): Array<{ id: string; username: string }> {
  const learned: Array<{ id: string; username: string }> = [];

  const remoteId = key?.remoteJidAlt?.endsWith('@lid') ? key.remoteJidAlt : key?.remoteJid;
  if (remoteId && key?.remoteJidUsername) {
    learned.push({ id: remoteId, username: normalizeUsername(key.remoteJidUsername) });
  }

  const participantId = key?.participantAlt?.endsWith('@lid') ? key.participantAlt : key?.participant;
  if (participantId && key?.participantUsername) {
    learned.push({ id: participantId, username: normalizeUsername(key.participantUsername) });
  }

  return learned;
}
