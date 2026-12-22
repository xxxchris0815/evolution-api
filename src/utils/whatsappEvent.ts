import { BadRequestException } from '@exceptions';
import { getKeyAuthor } from 'baileys';
import Long from 'long';

export type WhatsAppEventCall = 'audio' | 'video';

export type WhatsAppEventLocationInput = {
  latitude: number;
  longitude: number;
  name?: string;
  address?: string;
};

export type WhatsAppEventKey = {
  id: string;
  remoteJid: string;
  fromMe: boolean;
  participant?: string;
};

export type WhatsAppEventInput = {
  name?: string;
  description?: string;
  startTime?: string | number | Date;
  endTime?: string | number | Date;
  location?: WhatsAppEventLocationInput;
  call?: string;
  callLink?: string;
  extraGuestsAllowed?: boolean;
  isCanceled?: boolean;
  isCancelled?: boolean;
  isScheduleCall?: boolean;
  key?: Partial<WhatsAppEventKey>;
};

export type WhatsAppEventContent = {
  event: {
    name: string;
    description?: string;
    startDate: Date;
    endDate?: Date;
    location?: {
      degreesLatitude: number;
      degreesLongitude: number;
      name?: string;
      address?: string;
    };
    call?: WhatsAppEventCall;
    extraGuestsAllowed?: boolean;
    isCancelled: boolean;
    isScheduleCall: boolean;
  };
  edit?: WhatsAppEventKey;
};

export type EventRsvpChoice = 'UNKNOWN' | 'GOING' | 'NOT_GOING' | 'MAYBE';

export type EventRsvp = {
  response: EventRsvpChoice;
  responder: string;
  timestampMs?: number;
  extraGuestCount?: number;
};

export type EventResponseSummary = {
  response: Exclude<EventRsvpChoice, 'UNKNOWN'>;
  responders: string[];
};

const EVENT_RESPONSE_CHOICES: Record<number, EventRsvpChoice> = {
  0: 'UNKNOWN',
  1: 'GOING',
  2: 'NOT_GOING',
  3: 'MAYBE',
};

const SUMMARY_CHOICES: EventResponseSummary['response'][] = ['GOING', 'NOT_GOING', 'MAYBE'];

function reject(message: string): never {
  throw new BadRequestException(message);
}

function finiteNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'bigint') {
    return Number(value);
  }

  if (typeof value === 'string' && value.trim() && /^-?\d+(\.\d+)?$/.test(value.trim())) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  if (Long.isLong(value)) {
    return value.toNumber();
  }

  if (value && typeof value === 'object' && 'low' in value && 'high' in value) {
    const longValue = value as { low: number; high: number; unsigned?: boolean };
    try {
      return Long.fromBits(longValue.low, longValue.high, longValue.unsigned).toNumber();
    } catch {
      return undefined;
    }
  }

  if (value && typeof value === 'object' && typeof (value as { toNumber?: () => number }).toNumber === 'function') {
    const parsed = (value as { toNumber: () => number }).toNumber();
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  return undefined;
}

/** Unix seconds. Values above 1e12 are treated as milliseconds. */
export function toUnixSeconds(value: unknown): number | undefined {
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isNaN(time) ? undefined : Math.floor(time / 1000);
  }

  if (typeof value === 'string' && value.trim() && !/^-?\d+(\.\d+)?$/.test(value.trim())) {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? undefined : Math.floor(parsed / 1000);
  }

  const numeric = finiteNumber(value);
  if (numeric == null) {
    return undefined;
  }

  return Math.floor(Math.abs(numeric) > 1e12 ? numeric / 1000 : numeric);
}

function toUnixMillis(value: unknown): number | undefined {
  const numeric = finiteNumber(value);
  if (numeric == null) {
    return undefined;
  }

  return Math.floor(numeric);
}

function parseEventDate(value: unknown, field: string): Date {
  const seconds = toUnixSeconds(value);
  if (seconds == null) {
    reject(`${field} is invalid`);
  }

  return new Date(seconds * 1000);
}

function resolveCall(input: WhatsAppEventInput): WhatsAppEventCall | undefined {
  if (input.call && input.callLink && input.call !== input.callLink) {
    reject('call and callLink must match');
  }

  const call = input.call ?? input.callLink;
  if (call == null || call === '') {
    return undefined;
  }

  if (call !== 'audio' && call !== 'video') {
    reject('call must be "audio" or "video". Baileys creates the WhatsApp call link from that type');
  }

  return call;
}

function resolveCanceled(input: WhatsAppEventInput): boolean {
  if (input.isCanceled != null && input.isCancelled != null && input.isCanceled !== input.isCancelled) {
    reject('isCanceled and isCancelled must match');
  }

  return Boolean(input.isCanceled ?? input.isCancelled);
}

function resolveEditKey(input: WhatsAppEventInput): WhatsAppEventKey | undefined {
  if (!input.key) {
    return undefined;
  }

  const { id, remoteJid, fromMe, participant } = input.key;
  if (!id || !remoteJid || typeof fromMe !== 'boolean') {
    reject('key.id, key.remoteJid and key.fromMe are required to edit or cancel an event');
  }

  return {
    id,
    remoteJid,
    fromMe,
    ...(participant ? { participant } : {}),
  };
}

/**
 * Build the Baileys `sendMessage` content for a WhatsApp Event.
 * `call` / `callLink` accept `audio` or `video`; Baileys creates the join link.
 * `key` edits the original event (cancellation and updates use the same payload).
 */
export function buildWhatsAppEventContent(input: WhatsAppEventInput): WhatsAppEventContent {
  const name = input.name?.trim();
  if (!name) {
    reject('Event name is required');
  }

  if (input.startTime == null || input.startTime === '') {
    reject('startTime is required');
  }

  const startDate = parseEventDate(input.startTime, 'startTime');
  const endDate = input.endTime == null || input.endTime === '' ? undefined : parseEventDate(input.endTime, 'endTime');

  if (endDate && endDate.getTime() < startDate.getTime()) {
    reject('endTime must be greater than or equal to startTime');
  }

  const call = resolveCall(input);
  const description = input.description?.trim();
  let location: WhatsAppEventContent['event']['location'];
  if (input.location) {
    const { latitude, longitude, name: locationName, address } = input.location;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      reject('location.latitude and location.longitude are required');
    }

    location = {
      degreesLatitude: latitude,
      degreesLongitude: longitude,
      ...(locationName ? { name: locationName } : {}),
      ...(address ? { address } : {}),
    };
  }

  const edit = resolveEditKey(input);

  return {
    event: {
      name,
      ...(description ? { description } : {}),
      startDate,
      ...(endDate ? { endDate } : {}),
      ...(location ? { location } : {}),
      ...(call ? { call } : {}),
      ...(typeof input.extraGuestsAllowed === 'boolean' ? { extraGuestsAllowed: input.extraGuestsAllowed } : {}),
      isCancelled: resolveCanceled(input),
      isScheduleCall: Boolean(input.isScheduleCall),
    },
    ...(edit ? { edit } : {}),
  };
}

const BAILEYS_HIGH_LEVEL_CONTENT_KEYS = [
  'audio',
  'poll',
  'sticker',
  'event',
  'conversation',
  'text',
  'pin',
  'album',
  'stickerPack',
  'requestPhoneNumber',
  'sharePhoneNumber',
  'product',
  'react',
  'delete',
  'forward',
] as const;

export function shouldForwardAsRawProto(message: Record<string, unknown> | null | undefined, sender: string): boolean {
  if (!message || sender === 'status@broadcast') {
    return false;
  }

  // High-level Baileys content must go through generateWAMessageContent.
  // Forwarding it as a raw proto makes generateForwardMessageContent crash
  // with "Cannot set properties of undefined (setting 'contextInfo')".
  return !BAILEYS_HIGH_LEVEL_CONTENT_KEYS.some((key) => message[key] != null);
}

export function isSkippableEventAddon(contentType?: string | null): boolean {
  return contentType === 'encEventResponseMessage' || contentType === 'secretEncryptedMessage';
}

export function normalizeIncomingEventMessage<T extends Record<string, unknown>>(eventMessage: T): T {
  if (!eventMessage || typeof eventMessage !== 'object') {
    return eventMessage;
  }

  const startTime = toUnixSeconds(eventMessage.startTime);
  const endTime = toUnixSeconds(eventMessage.endTime);

  return {
    ...eventMessage,
    ...(startTime != null ? { startTime } : {}),
    ...(endTime != null ? { endTime } : {}),
    isCanceled: Boolean(eventMessage.isCanceled),
  };
}

export function extractEditedEventMessage(updateMessage: unknown): Record<string, unknown> | undefined {
  const message = updateMessage as {
    editedMessage?: { message?: { eventMessage?: Record<string, unknown> } };
    protocolMessage?: { editedMessage?: { eventMessage?: Record<string, unknown> } };
    eventMessage?: Record<string, unknown>;
  };

  const eventMessage =
    message?.editedMessage?.message?.eventMessage ||
    message?.protocolMessage?.editedMessage?.eventMessage ||
    message?.eventMessage;

  return eventMessage ? normalizeIncomingEventMessage(eventMessage) : undefined;
}

function responseChoice(value: unknown): EventRsvpChoice | undefined {
  if (typeof value === 'string') {
    const normalized = value.toUpperCase();
    if (normalized === 'UNKNOWN' || normalized === 'GOING' || normalized === 'NOT_GOING' || normalized === 'MAYBE') {
      return normalized;
    }
    return undefined;
  }

  const numeric = finiteNumber(value);
  if (numeric == null) {
    return undefined;
  }

  return EVENT_RESPONSE_CHOICES[numeric];
}

export function normalizeEventResponseEntry(entry: any, meId?: string): EventRsvp | null {
  if (!entry || typeof entry !== 'object') {
    return null;
  }

  const payload = entry.response ?? entry.eventResponseMessage ?? entry;
  const choice = responseChoice(payload?.response ?? (typeof payload === 'object' ? undefined : payload));
  const key = entry.eventResponseMessageKey ?? entry.key;
  let responder = typeof entry.responder === 'string' ? entry.responder : '';

  if (!responder && key) {
    try {
      responder = getKeyAuthor(key, meId);
    } catch {
      responder = key.participant || key.remoteJid || '';
    }
  }

  if (!choice || !responder) {
    return null;
  }

  const timestampMs = toUnixMillis(payload?.timestampMs ?? entry.senderTimestampMs ?? entry.timestampMs);
  const extraGuestCount = finiteNumber(payload?.extraGuestCount ?? entry.extraGuestCount);

  return {
    response: choice,
    responder,
    ...(timestampMs != null ? { timestampMs } : {}),
    ...(extraGuestCount != null ? { extraGuestCount } : {}),
  };
}

export function normalizeEventResponseList(entries: unknown, meId?: string): EventRsvp[] {
  if (!Array.isArray(entries)) {
    return [];
  }

  return entries
    .map((entry) => normalizeEventResponseEntry(entry, meId))
    .filter((entry): entry is EventRsvp => entry != null);
}

export function mergeEventResponses(existing: EventRsvp[] = [], incoming: EventRsvp[] = []): EventRsvp[] {
  const byResponder = new Map<string, EventRsvp>();

  for (const item of [...existing, ...incoming]) {
    if (item?.responder && item.response) {
      byResponder.set(item.responder, item);
    }
  }

  return [...byResponder.values()];
}

export function summarizeEventResponses(responses: EventRsvp[]): EventResponseSummary[] {
  const grouped: Record<EventResponseSummary['response'], string[]> = {
    GOING: [],
    NOT_GOING: [],
    MAYBE: [],
  };

  for (const item of responses) {
    if (item.response === 'GOING' || item.response === 'NOT_GOING' || item.response === 'MAYBE') {
      grouped[item.response].push(item.responder);
    }
  }

  return SUMMARY_CHOICES.map((response) => ({
    response,
    responders: grouped[response],
  }));
}

export function readStoredEventResponses(message: unknown): EventRsvp[] {
  let body = message;
  if (typeof message === 'string') {
    try {
      body = JSON.parse(message);
    } catch {
      return [];
    }
  }

  const list = (body as { eventResponses?: unknown })?.eventResponses;
  if (!Array.isArray(list)) {
    return [];
  }

  return list.filter(
    (item): item is EventRsvp =>
      !!item &&
      typeof item === 'object' &&
      typeof (item as EventRsvp).responder === 'string' &&
      typeof (item as EventRsvp).response === 'string',
  );
}
