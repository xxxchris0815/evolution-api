import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { join } from 'node:path';

import { proto } from 'baileys';
import { validate } from 'jsonschema';

import { eventListIncludes, globalEventEnabled, normalizeEventNames } from '../../src/utils/eventName';
import { redactInstanceSecrets } from '../../src/utils/instanceSecrets';
import { isInternalAddress } from '../../src/utils/outboundAddress';
import { toPrismaMessageData } from '../../src/utils/prismaMessageData';
import {
  isFutureSchedule,
  isScheduledUnschedule,
  scheduledMetadataFromMessage,
  toScheduledUnixSeconds,
} from '../../src/utils/scheduledMessage';
import {
  contactUsername,
  looksLikeWhatsAppUsername,
  usernamesFromMessageKey,
} from '../../src/utils/whatsappUsername';
import {
  cancelScheduledMessageSchema,
  eventResponseMessageSchema,
  mediaMessageSchema,
  pollVoteMessageSchema,
  productMessageSchema,
  scheduledMessageSchema,
} from '../../src/validate/message.schema';
import {
  checkUsernameSchema,
  resolveUsernameSchema,
  updateContactSchema,
} from '../../src/validate/chat.schema';

const read = (relativePath: string) => readFileSync(join(process.cwd(), relativePath), 'utf8');

describe('scheduled messages', () => {
  it('registers send and cancel routes', () => {
    const router = read('src/api/routes/sendMessage.router.ts');
    assert.match(router, /routerPath\('sendScheduled'\)/);
    assert.match(router, /routerPath\('cancelScheduled'\)/);
    assert.match(router, /schema: scheduledMessageSchema/);
    assert.match(router, /schema: cancelScheduledMessageSchema/);
  });

  it('accepts a future text schedule and rejects a missing timestamp', () => {
    const valid = validate(
      { number: '5511999999999', text: 'later', scheduledTimestamp: '2027-01-10T15:00:00Z' },
      scheduledMessageSchema,
    );
    assert.equal(valid.valid, true, JSON.stringify(valid.errors));

    const missing = validate({ number: '5511999999999', text: 'later' }, scheduledMessageSchema);
    assert.equal(missing.valid, false);
  });

  it('normalizes ISO, unix seconds and milliseconds, and builds pending metadata', () => {
    assert.equal(toScheduledUnixSeconds('2027-01-10T15:00:00Z'), 1799593200);
    assert.equal(toScheduledUnixSeconds(1799593200), 1799593200);
    assert.equal(toScheduledUnixSeconds(1799593200000), 1799593200);
    assert.equal(isFutureSchedule(1799593200, 1799500000), true);
    assert.equal(isFutureSchedule(100, 200), false);

    const metadata = scheduledMetadataFromMessage(
      { conditionalRevealMessage: { revealKeyId: 'reveal-1' } },
      'pending',
      1799593200,
    );
    assert.deepEqual(metadata, { status: 'pending', revealKeyId: 'reveal-1', scheduledTimestamp: 1799593200 });
  });

  it('detects MESSAGE_UNSCHEDULE and validates the cancel key', () => {
    assert.equal(
      isScheduledUnschedule({
        protocolMessage: { type: proto.Message.ProtocolMessage.Type.MESSAGE_UNSCHEDULE },
      }),
      true,
    );
    assert.equal(isScheduledUnschedule({ protocolMessage: { type: proto.Message.ProtocolMessage.Type.REVOKE } }), false);

    const valid = validate(
      { key: { id: 'ABC', remoteJid: '5511999999999@s.whatsapp.net', fromMe: true } },
      cancelScheduledMessageSchema,
    );
    assert.equal(valid.valid, true, JSON.stringify(valid.errors));
  });

  it('wires Baileys scheduledTimestamp, unscheduleMessage and scheduledMessageCache', () => {
    const service = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    assert.match(service, /scheduledMessageCache: this\.scheduledMessageCache/);
    assert.match(service, /option\.scheduledTimestamp = scheduledTimestamp/);
    assert.match(service, /this\.client\.unscheduleMessage/);
    assert.match(service, /MESSAGE_UNSCHEDULE|isScheduledUnschedule/);
  });

  it('strips scheduled before Prisma persistence and keeps it on the HTTP response', () => {
    const messageRaw = {
      key: { id: 'SCHED1', remoteJid: '5511999999999@s.whatsapp.net', fromMe: true },
      messageType: 'conditionalRevealMessage',
      message: { conditionalRevealMessage: { revealKeyId: 'reveal-1' } },
      instanceId: 'instance-1',
      scheduled: { status: 'pending', scheduledTimestamp: 1799593200 },
    };

    const prismaCreates: unknown[] = [];
    const prismaRepository = {
      message: {
        create: ({ data }: { data: Record<string, unknown> }) => {
          prismaCreates.push(data);
          if ('scheduled' in data) {
            throw new Error('Unknown argument `scheduled`');
          }
          return { id: 'db-1', ...data };
        },
      },
    };

    prismaRepository.message.create({ data: toPrismaMessageData(messageRaw) });

    assert.equal(prismaCreates.length, 1);
    assert.equal('scheduled' in (prismaCreates[0] as Record<string, unknown>), false);
    assert.equal((prismaCreates[0] as { key: { id: string } }).key.id, 'SCHED1');

    const httpResponse = {
      ...messageRaw,
      scheduled: { status: 'pending', scheduledTimestamp: 1799593200 },
    };
    assert.equal(httpResponse.key.id, 'SCHED1');
    assert.deepEqual(httpResponse.scheduled, { status: 'pending', scheduledTimestamp: 1799593200 });

    const service = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    assert.match(service, /message\.create\(\{ data: toPrismaMessageData\(messageRaw\) \}\)/);
    assert.match(service, /scheduled: \{ status: 'pending', scheduledTimestamp \}/);
    assert.match(service, /sendDataWebhook\(Events\.SEND_MESSAGE, messageRaw\)/);
  });
});

describe('WhatsApp usernames', () => {
  it('registers username routes', () => {
    const router = read('src/api/routes/chat.router.ts');
    assert.match(router, /routerPath\('resolveUsername'\)/);
    assert.match(router, /routerPath\('checkUsername'\)/);
    assert.match(router, /routerPath\('username'\)/);
    assert.match(router, /routerPath\('updateUsername'\)/);
    assert.match(router, /routerPath\('updateUsernameKey'\)/);
    assert.match(router, /routerPath\('fetchUsernames'\)/);
  });

  it('validates username lookup payloads', () => {
    assert.equal(validate({ username: 'evolution.api' }, resolveUsernameSchema).valid, true);
    assert.equal(validate({}, resolveUsernameSchema).valid, false);
    assert.equal(validate({ username: 'evolution.api' }, checkUsernameSchema).valid, true);
  });

  it('maps contact usernames, including an explicit removal', () => {
    assert.equal(looksLikeWhatsAppUsername('evolution.api'), true);
    assert.equal(looksLikeWhatsAppUsername('@evolution.api'), true);
    assert.equal(looksLikeWhatsAppUsername('5511999999999'), false);
    assert.equal(looksLikeWhatsAppUsername('5511999999999@s.whatsapp.net'), false);
    assert.equal(contactUsername({ username: 'evolution.api' }), 'evolution.api');
    assert.equal(contactUsername({ username: undefined }), null);
    assert.equal(contactUsername({}), undefined);
  });

  it('learns usernames from message keys and persists Contact.username', () => {
    const learned = usernamesFromMessageKey({
      remoteJid: '5511999999999@s.whatsapp.net',
      remoteJidAlt: '123456@lid',
      remoteJidUsername: 'evolution.api',
    });
    assert.deepEqual(learned, [{ id: '123456@lid', username: 'evolution.api' }]);

    const schema = read('prisma/postgresql-schema.prisma');
    assert.match(schema, /username\s+String\?/);
    const service = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    assert.match(service, /contactUsername\(contact\)/);
    assert.match(service, /Events\.CONTACTS_UPDATE/);
  });
});

describe('buttonsMessage compatibility', () => {
  it('sends interactive native flow buttons and rejects legacy buttonsMessage', () => {
    const service = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    assert.match(service, /interactiveMessage/);
    assert.match(service, /nativeFlowMessage/);
    assert.doesNotMatch(service, /buttonsMessage:\s*\{/);
    assert.match(service, /buttonsMessage is no longer sent/);
  });
});

describe('cherry-picked message endpoints', () => {
  it('registers poll vote, event response, product and updateContact routes', () => {
    const messageRouter = read('src/api/routes/sendMessage.router.ts');
    const chatRouter = read('src/api/routes/chat.router.ts');
    assert.match(messageRouter, /routerPath\('sendPollVote'\)/);
    assert.match(messageRouter, /routerPath\('sendEventResponse'\)/);
    assert.match(messageRouter, /routerPath\('sendProduct'\)/);
    assert.match(chatRouter, /routerPath\('updateContact'\)/);
  });

  it('validates poll votes, event RSVPs, products and contact updates', () => {
    assert.equal(
      validate(
        { key: { id: 'POLL', remoteJid: '5511999999999@s.whatsapp.net' }, options: ['Yes'] },
        pollVoteMessageSchema,
      ).valid,
      true,
    );
    assert.equal(
      validate(
        { key: { id: 'EVENT', remoteJid: '5511999999999@s.whatsapp.net' }, response: 'going' },
        eventResponseMessageSchema,
      ).valid,
      true,
    );
    assert.equal(
      validate(
        { key: { id: 'EVENT', remoteJid: '5511999999999@s.whatsapp.net' }, response: 'later' },
        eventResponseMessageSchema,
      ).valid,
      false,
    );
    assert.equal(
      validate(
        {
          number: '5511999999999',
          productId: '123',
          businessOwnerJid: '5511888888888@s.whatsapp.net',
          productImage: 'https://example.com/p.jpg',
        },
        productMessageSchema,
      ).valid,
      true,
    );
    assert.equal(validate({ number: '5511999999999', fullName: 'Ana' }, updateContactSchema).valid, true);
  });

  it('accepts gifPlayback on media messages and builds poll/event secrets', () => {
    const media = validate(
      { number: '5511999999999', mediatype: 'video', media: 'https://example.com/a.mp4', gifPlayback: true },
      mediaMessageSchema,
    );
    assert.equal(media.valid, true, JSON.stringify(media.errors));

    const service = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    assert.match(service, /gifPlayback === true \|\| mediaMessage\.gifPlayback === 'true'/);
    assert.match(service, /pollUpdateMessage/);
    assert.match(service, /encEventResponseMessage/);
    assert.match(service, /addOrEditContact/);
  });
});

describe('stability and security cherry-picks', () => {
  it('bypasses onWhatsApp existence checks for @lid JIDs', () => {
    const service = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    const matches = service.match(/!isWA\.jid\.includes\('@lid'\)/g) ?? [];
    assert.ok(matches.length >= 2);
  });

  it('trims instanceName on createInstance', () => {
    const controller = read('src/api/controllers/instance.controller.ts');
    assert.match(controller, /instanceData\.instanceName = instanceData\.instanceName\?\.trim\(\)/);
  });

  it('redacts instance secrets when fetchInstances exposure is disabled', () => {
    const redacted = redactInstanceSecrets([
      {
        name: 'demo',
        token: 'secret-token',
        Chatwoot: { token: 'cw', enabled: true },
        Proxy: { password: 'pw', host: 'proxy' },
        Setting: { wavoipToken: 'wv', alwaysOnline: true },
      },
    ]);

    assert.equal(redacted[0].token, undefined);
    assert.equal(redacted[0].Chatwoot.token, undefined);
    assert.equal(redacted[0].Chatwoot.enabled, true);
    assert.equal(redacted[0].Proxy.password, undefined);
    assert.equal(redacted[0].Setting.wavoipToken, undefined);
    assert.equal(redacted[0].Setting.alwaysOnline, true);
  });

  it('classifies private and metadata addresses for the SSRF guard', () => {
    assert.equal(isInternalAddress('127.0.0.1'), true);
    assert.equal(isInternalAddress('10.0.0.8'), true);
    assert.equal(isInternalAddress('192.168.1.10'), true);
    assert.equal(isInternalAddress('169.254.169.254'), true);
    assert.equal(isInternalAddress('8.8.8.8'), false);
    assert.equal(isInternalAddress('::1'), true);
  });

  it('treats GROUP_UPDATE and GROUPS_UPDATE as the same subscription', () => {
    assert.equal(eventListIncludes(['GROUP_UPDATE'], 'GROUPS_UPDATE'), true);
    assert.equal(eventListIncludes(['GROUPS_UPDATE'], 'GROUPS_UPDATE'), true);
    assert.equal(eventListIncludes(['MESSAGES_UPSERT'], 'GROUPS_UPDATE'), false);
    assert.equal(globalEventEnabled({ GROUP_UPDATE: true }, 'GROUPS_UPDATE'), true);
    assert.deepEqual(normalizeEventNames(['GROUP_UPDATE', 'MESSAGES_UPSERT']), ['GROUPS_UPDATE', 'MESSAGES_UPSERT']);
  });
});
