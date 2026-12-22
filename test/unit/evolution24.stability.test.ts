import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { validate } from 'jsonschema';

import {
  buildReferralAttributes,
  getAdsMessage,
  isAdsMessage,
  isBotInitCommand,
  isLidDigitsUsedAsPhone,
  isUnresolvedLid,
  resolveChatwootPhoneJid,
} from '../../src/api/integrations/chatbot/chatwoot/utils/chatwoot-helpers';
import { decodeFileId, idsOfType } from '../../src/utils/auth-state-key-ids';
import { buildChatsUpdatePayload } from '../../src/utils/chatsUpdatePayload';
import { buildGroupReceiptUpdate } from '../../src/utils/groupReceipt';
import { shouldRequestPairingCode } from '../../src/utils/pairingCode';
import { unwrapEphemeral } from '../../src/utils/unwrapEphemeral';
import { updateParticipantsSchema } from '../../src/validate/group.schema';

const read = (relativePath: string) => readFileSync(join(process.cwd(), relativePath), 'utf8');

describe('ephemeral unwrapping', () => {
  it('returns the inner message for disappearing chats', () => {
    const inner = { imageMessage: { caption: 'secret', mimetype: 'image/jpeg' } };
    const wrapped = { ephemeralMessage: { message: inner } };

    assert.deepEqual(unwrapEphemeral(wrapped), inner);
    assert.deepEqual(unwrapEphemeral(inner), inner);
    assert.equal(unwrapEphemeral(null), null);
  });

  it('is used by prepareMessage and S3 media detection', () => {
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    assert.match(baileys, /const content = unwrapEphemeral\(message\.message\)/);
    assert.match(baileys, /const content = unwrapEphemeral\(received\?\.message\)/);
    assert.match(baileys, /const sentContent = unwrapEphemeral\(messageSent\?\.message\)/);
    assert.match(baileys, /msg\.message\[subtype\]\?\.message/);

    const channel = read('src/api/services/channel.service.ts');
    assert.match(channel, /message\.message\?\.ephemeralMessage\?\.message/);
  });
});

describe('Chatwoot failed messages, LID and ads', () => {
  it('marks outgoing WhatsApp ERROR updates as failed in Chatwoot', () => {
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    const chatwoot = read('src/api/integrations/chatbot/chatwoot/services/chatwoot.service.ts');

    assert.match(baileys, /key\.fromMe && status\[update\.status\] === 'ERROR'/);
    assert.match(baileys, /markMessageAsFailed\(findMessage/);
    assert.match(chatwoot, /public async markMessageAsFailed/);
    assert.match(chatwoot, /status = 3/);
  });

  it('keeps unresolved LID contacts off the phone-number path', () => {
    assert.equal(
      resolveChatwootPhoneJid({ addressingMode: 'lid', remoteJid: '123456789012345@lid' }, false),
      '123456789012345@lid',
    );
    assert.equal(
      resolveChatwootPhoneJid(
        {
          addressingMode: 'lid',
          remoteJid: '123456789012345@lid',
          remoteJidAlt: '5511999999999@s.whatsapp.net',
        },
        false,
      ),
      '5511999999999@s.whatsapp.net',
    );
    assert.equal(isUnresolvedLid('123456789012345@lid'), true);
    assert.equal(isLidDigitsUsedAsPhone('123456789012345@lid', '+123456789012345'), true);
    assert.equal(isLidDigitsUsedAsPhone('123456789012345@lid', '+5511999999999'), false);

    const chatwoot = read('src/api/integrations/chatbot/chatwoot/services/chatwoot.service.ts');
    assert.match(chatwoot, /unresolvedLid/);
    assert.match(chatwoot, /findContactByIdentifier\(instance, phoneNumber\)/);
    assert.match(chatwoot, /!isLidJid\(jid\)/);
  });

  it('forwards full Meta ad-referral metadata into Chatwoot content_attributes', () => {
    const ads = getAdsMessage({
      message: {
        extendedTextMessage: {
          contextInfo: {
            externalAdReply: {
              title: 'Promo',
              body: 'Buy now',
              thumbnailUrl: 'https://cdn.example/thumb.jpg',
              sourceUrl: 'https://fb.me/ad',
              sourceId: 'ad-123',
              sourceType: 'ad',
              mediaType: 'image',
              mediaUrl: 'https://cdn.example/ad.jpg',
            },
          },
        },
      },
    });

    assert.equal(isAdsMessage(ads), true);
    assert.deepEqual(buildReferralAttributes(ads), {
      source_id: 'ad-123',
      source_type: 'ad',
      source_url: 'https://fb.me/ad',
      headline: 'Promo',
      body: 'Buy now',
      media_type: 'image',
      media_url: 'https://cdn.example/ad.jpg',
      image_url: 'https://cdn.example/thumb.jpg',
    });

    const chatwoot = read('src/api/integrations/chatbot/chatwoot/services/chatwoot.service.ts');
    assert.match(chatwoot, /contentAttributes\.referral = referral/);
    assert.match(chatwoot, /referralAttributes/);
  });

  it('recognizes iniciar:<number> alongside init', () => {
    assert.equal(isBotInitCommand('init'), true);
    assert.equal(isBotInitCommand('init:5511999999999'), true);
    assert.equal(isBotInitCommand('iniciar'), true);
    assert.equal(isBotInitCommand('iniciar:5511999999999'), true);
    assert.equal(isBotInitCommand('INIT:5511'), true);
    assert.equal(isBotInitCommand('initialize'), false);
    assert.equal(isBotInitCommand('please iniciar'), false);

    const chatwoot = read('src/api/integrations/chatbot/chatwoot/services/chatwoot.service.ts');
    assert.match(chatwoot, /isBotInitCommand\(command\)/);
  });
});

describe('auth store listIds', () => {
  it('lists ids of a type without mixing sender-key-memory into sender-key', () => {
    const names = [
      'message-secret-abc',
      'message-secret-def',
      'sender-key-group::user',
      'sender-key-memory-group',
      'creds',
    ];

    assert.deepEqual(idsOfType('message-secret', names), ['abc', 'def']);
    assert.deepEqual(idsOfType('sender-key', names), ['group::user']);
    assert.equal(decodeFileId('sender-key', '1203--user'), '1203::user');
    assert.equal(decodeFileId('app-state-sync-key', 'aa__bb'), 'aa/bb');
  });

  it('is implemented on Prisma and Redis auth stores', () => {
    const prismaStore = read('src/utils/use-multi-file-auth-state-prisma.ts');
    const redisStore = read('src/utils/use-multi-file-auth-state-redis-db.ts');

    assert.match(prismaStore, /listIds: async function\*/);
    assert.match(redisStore, /listIds: async function\*/);
    assert.match(prismaStore, /idsOfType/);
    assert.match(redisStore, /idsOfType/);
  });
});

describe('pairing code single request', () => {
  it('requests a pairing code only once per socket', () => {
    const socketA = { id: 'a' };
    const socketB = { id: 'b' };

    assert.equal(shouldRequestPairingCode('5511999999999', null, socketA), true);
    assert.equal(shouldRequestPairingCode('5511999999999', socketA, socketA), false);
    assert.equal(shouldRequestPairingCode('5511999999999', socketA, socketB), true);
    assert.equal(shouldRequestPairingCode(null, null, socketA), false);

    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    assert.match(baileys, /shouldRequestPairingCode\(this\.phoneNumber, this\.pairingCodeSocket, this\.client\)/);
    assert.match(baileys, /this\.pairingCodeSocket = socket/);
  });
});

describe('webhook and group updates', () => {
  it('includes archived, pinned and unreadCount in CHATS_UPDATE payloads', () => {
    assert.deepEqual(
      buildChatsUpdatePayload({ id: '5511@s.whatsapp.net', archived: true, pinned: 1710000000, unreadCount: 3 }, 'inst-1'),
      {
        remoteJid: '5511@s.whatsapp.net',
        instanceId: 'inst-1',
        archived: true,
        pinned: 1710000000,
        unreadCount: 3,
      },
    );
    assert.deepEqual(buildChatsUpdatePayload({ id: 'chat', pinned: null }, 'inst-1'), {
      remoteJid: 'chat',
      instanceId: 'inst-1',
      pinned: 0,
    });
  });

  it('emits group delivery and read receipts as MESSAGES_UPDATE', () => {
    assert.deepEqual(
      buildGroupReceiptUpdate(
        {
          key: { id: 'ABC', remoteJid: '1203@g.us', fromMe: true },
          receipt: { userJid: '5511@s.whatsapp.net', receiptTimestamp: 10 },
        },
        'inst-1',
      ),
      {
        keyId: 'ABC',
        remoteJid: '1203@g.us',
        fromMe: true,
        participant: '5511@s.whatsapp.net',
        status: 'DELIVERY_ACK',
        instanceId: 'inst-1',
      },
    );
    assert.equal(
      buildGroupReceiptUpdate(
        {
          key: { id: 'ABC', remoteJid: '1203@g.us', fromMe: true },
          receipt: { userJid: '5511@s.whatsapp.net', readTimestamp: 11 },
        },
        'inst-1',
      )?.status,
      'READ',
    );
    assert.equal(
      buildGroupReceiptUpdate(
        {
          key: { id: 'ABC', remoteJid: '5511@s.whatsapp.net', fromMe: true },
          receipt: { userJid: '5511@s.whatsapp.net', receiptTimestamp: 10 },
        },
        'inst-1',
      ),
      null,
    );
  });

  it('accepts inviteOnAddFailure and clears the group cache on leave', () => {
    const valid = validate(
      {
        groupJid: '120363012345678901@g.us',
        action: 'add',
        participants: ['5511999999999'],
        inviteOnAddFailure: true,
        inviteCaption: 'Join us',
      },
      updateParticipantsSchema,
    );
    assert.equal(valid.valid, true, JSON.stringify(valid.errors));

    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    assert.match(baileys, /update\.inviteOnAddFailure/);
    assert.match(baileys, /sendGroupInviteV4/);
    assert.match(baileys, /groupMetadataCache\.delete\(id\.groupJid\)/);
  });
});

describe('database foundation', () => {
  it('widens name columns and adds Message indexes in additive migrations', () => {
    const postgres = read('prisma/postgresql-migrations/20261222120000_message_indexes_and_widen_names/migration.sql');
    const mysql = read('prisma/mysql-migrations/20261222120000_message_indexes_and_widen_names/migration.sql');
    const schema = read('prisma/postgresql-schema.prisma');

    assert.match(postgres, /ALTER TABLE "Chat" ALTER COLUMN "name" TYPE TEXT/);
    assert.match(postgres, /ALTER TABLE "Contact" ALTER COLUMN "pushName" TYPE TEXT/);
    assert.match(postgres, /ALTER TABLE "Message" ALTER COLUMN "pushName" TYPE TEXT/);
    assert.match(postgres, /Message_instanceId_chatwootMessageId_idx/);
    assert.match(postgres, /Message_instanceId_keyId_idx/);
    assert.match(postgres, /Message_instanceId_remoteJid_idx/);
    assert.doesNotMatch(postgres, /DROP TABLE|DROP COLUMN|DELETE FROM/i);

    assert.match(mysql, /MODIFY `name` TEXT NULL/);
    assert.match(schema, /@@index\(\[instanceId, chatwootMessageId\]\)/);
    assert.match(schema, /pushName\s+String\?\s+@db\.Text/);
  });
});
