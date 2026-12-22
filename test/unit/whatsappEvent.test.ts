import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { join } from 'node:path';

import { generateWAMessageContent, getAggregateResponsesInEventMessage, proto } from 'baileys';
import { validate } from 'jsonschema';
import Long from 'long';

import {
  buildWhatsAppEventContent,
  isSkippableEventAddon,
  mergeEventResponses,
  normalizeEventResponseList,
  normalizeIncomingEventMessage,
  shouldForwardAsRawProto,
  summarizeEventResponses,
  toUnixSeconds,
} from '../../src/utils/whatsappEvent';
import { eventMessageSchema } from '../../src/validate/message.schema';

const baseEvent = {
  number: '5511999999999',
  name: 'Team sync',
  description: 'Weekly planning',
  startTime: '2027-01-10T15:00:00Z',
  endTime: '2027-01-10T16:00:00Z',
  location: { latitude: -23.5505, longitude: -46.6333, name: 'Office' },
  call: 'video',
  extraGuestsAllowed: true,
};

describe('POST /message/sendEvent/:instanceName', () => {
  it('registers the event route with the event schema and controller', () => {
    const router = readFileSync(join(process.cwd(), 'src/api/routes/sendMessage.router.ts'), 'utf8');
    const controller = readFileSync(join(process.cwd(), 'src/api/controllers/sendMessage.controller.ts'), 'utf8');

    assert.match(router, /routerPath\('sendEvent'\)/);
    assert.match(router, /schema: eventMessageSchema/);
    assert.match(router, /sendMessageController\.sendEvent/);
    assert.match(controller, /eventMessage\(data\)/);
  });
});

describe('WhatsApp Event DTO schema', () => {
  it('accepts a group event with a video call type', () => {
    const result = validate(
      {
        ...baseEvent,
        number: '120363000000000000@g.us',
      },
      eventMessageSchema,
    );

    assert.equal(result.valid, true, JSON.stringify(result.errors));
  });

  it('rejects a missing name, an inverted time range is left to the builder, and a raw call URL', () => {
    const missingName = validate({ number: '5511999999999', startTime: '2027-01-10T15:00:00Z' }, eventMessageSchema);
    assert.equal(missingName.valid, false);

    const rawUrl = validate({ ...baseEvent, call: 'https://call.whatsapp.com/video/abc' }, eventMessageSchema);
    assert.equal(rawUrl.valid, false);

    const missingStart = validate({ number: '5511999999999', name: 'Team sync' }, eventMessageSchema);
    assert.equal(missingStart.valid, false);
  });

  it('accepts unix startTime and an edit key used to cancel', () => {
    const result = validate(
      {
        number: '5511999999999',
        name: 'Team sync',
        startTime: 1799593200,
        isCanceled: true,
        key: {
          id: 'BAE5EVENTID',
          remoteJid: '5511999999999@s.whatsapp.net',
          fromMe: true,
        },
      },
      eventMessageSchema,
    );

    assert.equal(result.valid, true, JSON.stringify(result.errors));
  });
});

describe('WhatsApp Event Baileys payload', () => {
  it('builds start/end dates, location and a video call for Baileys', async () => {
    const content = buildWhatsAppEventContent(baseEvent);
    assert.equal(content.event.name, 'Team sync');
    assert.equal(content.event.description, 'Weekly planning');
    assert.equal(content.event.startDate.toISOString(), '2027-01-10T15:00:00.000Z');
    assert.equal(content.event.endDate?.toISOString(), '2027-01-10T16:00:00.000Z');
    assert.equal(content.event.call, 'video');
    assert.equal(content.event.extraGuestsAllowed, true);
    assert.equal(content.event.isCancelled, false);
    assert.deepEqual(content.event.location, {
      degreesLatitude: -23.5505,
      degreesLongitude: -46.6333,
      name: 'Office',
    });
    assert.equal(content.edit, undefined);

    const generated = await generateWAMessageContent(content, {
      getCallLink: async () => 'token123',
    });

    assert.equal(generated.eventMessage?.name, 'Team sync');
    assert.equal(generated.eventMessage?.joinLink, 'https://call.whatsapp.com/video/token123');
    assert.equal(Number(generated.eventMessage?.startTime), 1799593200);
    assert.equal(Number(generated.eventMessage?.endTime), 1799596800);
    assert.equal(generated.eventMessage?.isCanceled, false);
    assert.equal(generated.eventMessage?.extraGuestsAllowed, true);
    assert.equal(generated.eventMessage?.location?.name, 'Office');
    assert.equal(generated.messageContextInfo?.messageSecret?.length, 32);
  });

  it('sends a cancellation as a Baileys edit of the original event', async () => {
    const content = buildWhatsAppEventContent({
      name: 'Team sync',
      startTime: 1799593200,
      isCanceled: true,
      callLink: 'audio',
      key: {
        id: 'BAE5EVENTID',
        remoteJid: '5511999999999@s.whatsapp.net',
        fromMe: true,
      },
    });

    assert.equal(content.event.call, 'audio');
    assert.equal(content.event.isCancelled, true);
    assert.equal(content.edit?.id, 'BAE5EVENTID');

    const generated = await generateWAMessageContent(content, {
      getCallLink: async () => 'voice-token',
    });

    assert.equal(generated.protocolMessage?.type, proto.Message.ProtocolMessage.Type.MESSAGE_EDIT);
    assert.equal(generated.protocolMessage?.key?.id, 'BAE5EVENTID');
    assert.equal(generated.protocolMessage?.editedMessage?.eventMessage?.isCanceled, true);
    assert.equal(
      generated.protocolMessage?.editedMessage?.eventMessage?.joinLink,
      'https://call.whatsapp.com/voice/voice-token',
    );
  });

  it('rejects an end time before the start time', () => {
    assert.throws(
      () =>
        buildWhatsAppEventContent({
          name: 'Team sync',
          startTime: '2027-01-10T16:00:00Z',
          endTime: '2027-01-10T15:00:00Z',
        }),
      (error: unknown) => {
        assert.equal((error as { status: number }).status, 400);
        assert.match(String((error as { message?: unknown }).message), /endTime/);
        return true;
      },
    );
  });

  it('keeps event messages on the native Baileys send path', () => {
    assert.equal(shouldForwardAsRawProto({ event: { name: 'Team sync' } }, '5511@s.whatsapp.net'), false);
    assert.equal(shouldForwardAsRawProto({ poll: { name: 'Q' } }, '5511@s.whatsapp.net'), false);
    assert.equal(
      shouldForwardAsRawProto({ pin: { id: 'ABC', remoteJid: '5511@s.whatsapp.net', fromMe: true }, type: 1 }, '5511@s.whatsapp.net'),
      false,
    );
    assert.equal(
      shouldForwardAsRawProto({ locationMessage: { degreesLatitude: 1 } }, '120363@g.us'),
      true,
    );
    assert.equal(shouldForwardAsRawProto({ status: { content: { text: 'hi' } } }, 'status@broadcast'), false);
  });
});

describe('WhatsApp Event storage and RSVPs', () => {
  it('normalizes protobuf Long timestamps on incoming events', () => {
    const normalized = normalizeIncomingEventMessage({
      name: 'Team sync',
      startTime: Long.fromNumber(1799593200),
      endTime: Long.fromNumber(1799596800),
      isCanceled: 0,
    });

    assert.equal(normalized.startTime, 1799593200);
    assert.equal(normalized.endTime, 1799596800);
    assert.equal(normalized.isCanceled, false);
    assert.equal(toUnixSeconds('2027-01-10T15:00:00.000Z'), 1799593200);
  });

  it('merges RSVPs by responder and matches Baileys aggregation', () => {
    const me = '5511888888888@s.whatsapp.net';
    const goingKey = {
      remoteJid: '5511999999999@s.whatsapp.net',
      id: 'RSVP1',
      fromMe: false,
    };
    const maybeKey = {
      remoteJid: '5511977777777@s.whatsapp.net',
      id: 'RSVP2',
      fromMe: false,
    };

    const first = normalizeEventResponseList(
      [
        {
          eventResponseMessageKey: goingKey,
          response: { response: proto.Message.EventResponseMessage.EventResponseType.MAYBE, timestampMs: 10 },
        },
      ],
      me,
    );
    const second = normalizeEventResponseList(
      [
        {
          eventResponseMessageKey: goingKey,
          response: { response: proto.Message.EventResponseMessage.EventResponseType.GOING, timestampMs: 20 },
        },
        {
          eventResponseMessageKey: maybeKey,
          response: { response: proto.Message.EventResponseMessage.EventResponseType.MAYBE, extraGuestCount: 1 },
        },
      ],
      me,
    );

    const merged = mergeEventResponses(first, second);
    assert.equal(merged.length, 2);
    assert.equal(merged.find((item) => item.responder === goingKey.remoteJid)?.response, 'GOING');

    const summary = summarizeEventResponses(merged);
    const baileysSummary = getAggregateResponsesInEventMessage(
      {
        eventResponses: second.map((item) => ({
          eventResponseMessageKey: { remoteJid: item.responder, id: 'x', fromMe: false },
          response: {
            response: proto.Message.EventResponseMessage.EventResponseType[item.response],
          },
        })),
      },
      me,
    );

    assert.deepEqual(
      summary.find((item) => item.response === 'GOING')?.responders,
      baileysSummary.find((item) => item.response === 'GOING')?.responders,
    );
    assert.deepEqual(summary.find((item) => item.response === 'MAYBE')?.responders, [maybeKey.remoteJid]);
    assert.deepEqual(summary.find((item) => item.response === 'NOT_GOING')?.responders, []);
  });

  it('skips encrypted event addons that Baileys re-emits on messages.update', () => {
    assert.equal(isSkippableEventAddon('encEventResponseMessage'), true);
    assert.equal(isSkippableEventAddon('secretEncryptedMessage'), true);
    assert.equal(isSkippableEventAddon('eventMessage'), false);
    assert.equal(isSkippableEventAddon('pollUpdateMessage'), false);
  });
});
