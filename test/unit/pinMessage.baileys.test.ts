import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { generateForwardMessageContent, generateWAMessageContent, proto } from 'baileys';

import { resolvePinInChatType } from '../../src/utils/baileys724Media';
import { toPrismaMessageData } from '../../src/utils/prismaMessageData';
import { shouldForwardAsRawProto } from '../../src/utils/whatsappEvent';

const read = (relativePath: string) => readFileSync(join(process.cwd(), relativePath), 'utf8');

const selfChatKey = {
  id: 'SELFCHATMEDIA1',
  remoteJid: '5511999999999@s.whatsapp.net',
  fromMe: true,
};

const generateOptions = {
  logger: {
    info() {},
    warn() {},
    error() {},
    debug() {},
    trace() {},
    child() {
      return this;
    },
  },
  upload: async () => ({}),
};

describe('Baileys 7.2.4 pinMessage runtime path', () => {
  it('does not forward pin payloads as raw proto messages', () => {
    const pinPayload = {
      pin: selfChatKey,
      type: resolvePinInChatType('PIN_FOR_ALL'),
      time: 86400,
    };
    const unpinPayload = {
      pin: selfChatKey,
      type: resolvePinInChatType('UNPIN_FOR_ALL'),
    };

    assert.equal(shouldForwardAsRawProto(pinPayload, selfChatKey.remoteJid), false);
    assert.equal(shouldForwardAsRawProto(unpinPayload, selfChatKey.remoteJid), false);
    assert.equal(shouldForwardAsRawProto({ imageMessage: { mimetype: 'image/jpeg' } }, selfChatKey.remoteJid), true);
  });

  it('reproduces the generateForwardMessageContent crash when a pin payload is forwarded as proto', () => {
    const forwardedPin = {
      key: { remoteJid: selfChatKey.remoteJid, fromMe: true },
      message: {
        pin: selfChatKey,
        type: resolvePinInChatType(1),
        time: 86400,
      },
    };

    assert.throws(
      () => generateForwardMessageContent(forwardedPin as never, false),
      /Cannot set properties of undefined \(setting 'contextInfo'\)/,
    );
  });

  it('builds PIN_FOR_ALL content with Baileys generateWAMessageContent', async () => {
    const content = {
      pin: selfChatKey,
      type: resolvePinInChatType('PIN_FOR_ALL'),
      time: 86400 as const,
    };

    const generated = await generateWAMessageContent(content, generateOptions);

    assert.equal(generated.pinInChatMessage?.type, proto.PinInChat.Type.PIN_FOR_ALL);
    assert.equal(generated.pinInChatMessage?.key?.id, selfChatKey.id);
    assert.equal(generated.pinInChatMessage?.key?.remoteJid, selfChatKey.remoteJid);
    assert.equal(generated.messageContextInfo?.messageAddOnDurationInSecs, 86400);
  });

  it('builds UNPIN_FOR_ALL content with Baileys generateWAMessageContent', async () => {
    const content = {
      pin: selfChatKey,
      type: resolvePinInChatType('UNPIN_FOR_ALL'),
    };

    const generated = await generateWAMessageContent(content, generateOptions);

    assert.equal(generated.pinInChatMessage?.type, proto.PinInChat.Type.UNPIN_FOR_ALL);
    assert.equal(generated.pinInChatMessage?.key?.id, selfChatKey.id);
    assert.equal(generated.messageContextInfo?.messageAddOnDurationInSecs, 0);
  });

  it('persists generated pin messages through toPrismaMessageData', async () => {
    const generated = await generateWAMessageContent(
      {
        pin: selfChatKey,
        type: resolvePinInChatType(2),
      },
      generateOptions,
    );

    const prismaData = toPrismaMessageData({
      key: { ...selfChatKey, id: 'PINNED1' },
      message: generated,
      messageTimestamp: 1797905493,
      scheduled: { status: 'pending' },
    });

    assert.equal(prismaData.message.pinInChatMessage.type, proto.PinInChat.Type.UNPIN_FOR_ALL);
    assert.equal('scheduled' in prismaData, false);

    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    assert.match(baileys, /public async pinMessage\(data: PinMessageDto\)/);
    assert.match(baileys, /pin: data\.key/);
    assert.match(baileys, /type: resolvePinInChatType\(data\.type\)/);
    assert.match(baileys, /data: toPrismaMessageData\(messageRaw\)/);
  });
});
