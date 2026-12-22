import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { proto } from 'baileys';
import { validate } from 'jsonschema';

import { EventController } from '../../src/api/integrations/event/event.controller';
import { Events } from '../../src/api/types/wa.types';
import { isPinDuration, resolvePinInChatType, toWaMediaUpload } from '../../src/utils/baileys724Media';
import {
  albumMessageSchema,
  createCallLinkSchema,
  pinMessageSchema,
  statusMessageSchema,
  stickerPackMessageSchema,
} from '../../src/validate/message.schema';
import {
  communityCreateSchema,
  communityJoinApprovalModeSchema,
  communityLinkGroupSchema,
} from '../../src/validate/community.schema';
import {
  groupJoinApprovalModeSchema,
  groupMemberShareHistoryModeSchema,
  groupRequestParticipantsUpdateSchema,
  groupUpdateMemberLabelSchema,
} from '../../src/validate/group.schema';
import { newsletterCreateSchema, newsletterFetchMessagesSchema, newsletterMetadataSchema } from '../../src/validate/newsletter.schema';
import { muteChatSchema, pinChatSchema, starMessageSchema } from '../../src/validate/chat.schema';
import { productCreateSchema, updateBussinesProfileSchema } from '../../src/validate/business.schema';
import { handleMessageLabelSchema } from '../../src/validate/label.schema';

const read = (relativePath: string) => readFileSync(join(process.cwd(), relativePath), 'utf8');

const COMMUNITY_METHODS = [
  'communityMetadata',
  'communityCreate',
  'communityCreateGroup',
  'communityLeave',
  'communityUpdateSubject',
  'communityLinkGroup',
  'communityUnlinkGroup',
  'communityFetchLinkedGroups',
  'communityRequestParticipantsList',
  'communityRequestParticipantsUpdate',
  'communityParticipantsUpdate',
  'communityUpdateDescription',
  'communityInviteCode',
  'communityRevokeInvite',
  'communityAcceptInvite',
  'communityRevokeInviteV4',
  'communityAcceptInviteV4',
  'communityGetInviteInfo',
  'communityToggleEphemeral',
  'communitySettingUpdate',
  'communityMemberAddMode',
  'communityJoinApprovalMode',
  'communityFetchAllParticipating',
];

const NEWSLETTER_METHODS = [
  'newsletterCreate',
  'newsletterUpdate',
  'newsletterSubscribers',
  'newsletterMetadata',
  'newsletterFollow',
  'newsletterUnfollow',
  'newsletterMute',
  'newsletterUnmute',
  'newsletterUpdateName',
  'newsletterUpdateDescription',
  'newsletterUpdatePicture',
  'newsletterRemovePicture',
  'newsletterReactMessage',
  'newsletterFetchMessages',
  'subscribeNewsletterUpdates',
  'newsletterAdminCount',
  'newsletterChangeOwner',
  'newsletterDemote',
  'newsletterDelete',
];

describe('group join requests and extra group settings', () => {
  it('registers routes and Baileys socket calls', () => {
    const router = read('src/api/routes/group.router.ts');
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');

    assert.match(router, /routerPath\('requestParticipants'\)/);
    assert.match(router, /routerPath\('updateRequestParticipants'\)/);
    assert.match(router, /routerPath\('updateJoinApprovalMode'\)/);
    assert.match(router, /routerPath\('updateMemberShareHistoryMode'\)/);
    assert.match(router, /routerPath\('updateMemberLabel'\)/);
    assert.match(baileys, /groupRequestParticipantsList\(data\.groupJid\)/);
    assert.match(baileys, /groupRequestParticipantsUpdate\(data\.groupJid, participants, data\.action\)/);
    assert.match(baileys, /groupJoinApprovalMode\(data\.groupJid, data\.mode\)/);
    assert.match(baileys, /groupMemberShareHistoryMode\(data\.groupJid, data\.mode\)/);
    assert.match(baileys, /updateMemberLabel\(data\.groupJid, data\.memberLabel\)/);
  });

  it('validates join-request and extra group setting payloads', () => {
    assert.equal(
      validate(
        { groupJid: '120363012345678901@g.us', participants: ['5511999999999'], action: 'approve' },
        groupRequestParticipantsUpdateSchema,
      ).valid,
      true,
    );
    assert.equal(
      validate({ groupJid: '120363012345678901@g.us', participants: ['5511999999999'], action: 'maybe' }, groupRequestParticipantsUpdateSchema)
        .valid,
      false,
    );
    assert.equal(validate({ groupJid: '120363012345678901@g.us', mode: 'on' }, groupJoinApprovalModeSchema).valid, true);
    assert.equal(
      validate({ groupJid: '120363012345678901@g.us', mode: 'all_member_share' }, groupMemberShareHistoryModeSchema).valid,
      true,
    );
    assert.equal(
      validate({ groupJid: '120363012345678901@g.us', memberLabel: 'VIP' }, groupUpdateMemberLabelSchema).valid,
      true,
    );
  });
});

describe('communities and newsletters', () => {
  it('wires every baileys@7.2.4 community and newsletter socket method', () => {
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    const communityRouter = read('src/api/routes/community.router.ts');
    const newsletterRouter = read('src/api/routes/newsletter.router.ts');
    const index = read('src/api/routes/index.router.ts');

    assert.match(index, /\/community/);
    assert.match(index, /\/newsletter/);

    for (const method of COMMUNITY_METHODS) {
      assert.match(baileys, new RegExp(`this\\.client\\.${method}\\(`), method);
    }
    for (const method of NEWSLETTER_METHODS) {
      assert.match(baileys, new RegExp(`this\\.client\\.${method}\\(`), method);
    }

    assert.match(communityRouter, /routerPath\('create'\)/);
    assert.match(communityRouter, /routerPath\('fetchAllParticipating'\)/);
    assert.match(newsletterRouter, /routerPath\('create'\)/);
    assert.match(newsletterRouter, /routerPath\('fetchMessages'\)/);
    assert.match(newsletterRouter, /routerPath\('subscribeUpdates'\)/);
  });

  it('validates community and newsletter payloads', () => {
    assert.equal(validate({ subject: 'Ops', body: 'Team' }, communityCreateSchema).valid, true);
    assert.equal(validate({ subject: 'Ops' }, communityCreateSchema).valid, false);
    assert.equal(
      validate({ groupJid: '1203630@g.us', parentCommunityJid: '1203631@g.us' }, communityLinkGroupSchema).valid,
      true,
    );
    assert.equal(validate({ communityJid: '1203631@g.us', mode: 'on' }, communityJoinApprovalModeSchema).valid, true);
    assert.equal(validate({ name: 'News' }, newsletterCreateSchema).valid, true);
    assert.equal(validate({ type: 'jid', key: '1203630@newsletter' }, newsletterMetadataSchema).valid, true);
    assert.equal(validate({ type: 'phone', key: 'x' }, newsletterMetadataSchema).valid, false);
    assert.equal(
      validate({ jid: '1203630@newsletter', count: 10, since: 0, after: 0 }, newsletterFetchMessagesSchema).valid,
      true,
    );
  });
});

describe('chat modifications, pins, albums and sticker packs', () => {
  it('extends chatModify and send paths', () => {
    const chatRouter = read('src/api/routes/chat.router.ts');
    const messageRouter = read('src/api/routes/sendMessage.router.ts');
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');

    assert.match(chatRouter, /routerPath\('pinChat'\)/);
    assert.match(chatRouter, /routerPath\('muteChat'\)/);
    assert.match(chatRouter, /routerPath\('starMessage'\)/);
    assert.match(chatRouter, /routerPath\('clearChat'\)/);
    assert.match(chatRouter, /routerPath\('deleteChat'\)/);
    assert.match(messageRouter, /routerPath\('pinMessage'\)/);
    assert.match(messageRouter, /routerPath\('sendAlbum'\)/);
    assert.match(messageRouter, /routerPath\('sendStickerPack'\)/);
    assert.match(baileys, /chatModify\(\{ pin: data\.pin \}/);
    assert.match(baileys, /chatModify\(\{ mute: data\.mute \}/);
    assert.match(baileys, /chatModify\(\{ star: \{ messages: data\.messages, star: data\.star \} \}/);
    assert.match(baileys, /chatModify\(\{ clear: true, lastMessages: \[last_message\] \}/);
    assert.match(baileys, /chatModify\(\{ delete: true, lastMessages: \[last_message\] \}/);
    assert.match(baileys, /association: \{ type: 'MEDIA_ALBUM', parent: parent\.key \}/);
    assert.match(baileys, /stickerPack:/);
    assert.match(baileys, /statusMentions/);
    assert.match(baileys, /addMessageLabel/);
    assert.match(baileys, /removeMessageLabel/);
  });

  it('validates pin, album, sticker pack, mute and status mention payloads', () => {
    assert.equal(validate({ chat: '5511999999999', pin: true }, pinChatSchema).valid, true);
    assert.equal(validate({ chat: '5511999999999', mute: null }, muteChatSchema).valid, true);
    assert.equal(
      validate({ chat: '5511999999999', messages: [{ id: 'ABC', fromMe: true }], star: true }, starMessageSchema).valid,
      true,
    );
    assert.equal(
      validate(
        { number: '5511999999999', key: { id: 'ABC', remoteJid: '5511999999999@s.whatsapp.net', fromMe: true }, type: 'PIN_FOR_ALL', time: 86400 },
        pinMessageSchema,
      ).valid,
      true,
    );
    assert.equal(
      validate(
        {
          number: '5511999999999',
          album: [
            { mediatype: 'image', media: 'https://example.com/a.jpg' },
            { mediatype: 'video', media: 'https://example.com/b.mp4' },
          ],
        },
        albumMessageSchema,
      ).valid,
      true,
    );
    assert.equal(
      validate(
        {
          number: '5511999999999',
          stickerPack: {
            name: 'Cats',
            publisher: 'Me',
            cover: 'https://example.com/cover.png',
            stickers: [{ data: 'https://example.com/cat.webp', emojis: ['😺'] }],
          },
        },
        stickerPackMessageSchema,
      ).valid,
      true,
    );
    assert.equal(
      validate({ type: 'text', content: 'hi', backgroundColor: '#000', font: 1, statusMentions: ['5511999999999'] }, statusMessageSchema)
        .valid,
      true,
    );
    assert.equal(validate({ number: '5511999999999', messageId: 'ABC', labelId: '1', action: 'add' }, handleMessageLabelSchema).valid, true);
  });

  it('maps pin types and media uploads to baileys@7.2.4 shapes', () => {
    assert.equal(resolvePinInChatType('PIN_FOR_ALL'), proto.PinInChat.Type.PIN_FOR_ALL);
    assert.equal(resolvePinInChatType('unpin'), proto.PinInChat.Type.UNPIN_FOR_ALL);
    assert.equal(isPinDuration(604800), true);
    assert.equal(isPinDuration(123), false);
    assert.deepEqual(toWaMediaUpload('https://cdn.example.com/a.jpg'), { url: 'https://cdn.example.com/a.jpg' });
    assert.equal(Buffer.isBuffer(toWaMediaUpload(Buffer.from('hello').toString('base64'))), true);
  });
});

describe('usernames, outreach limits, business and calls', () => {
  it('registers remaining Baileys lookups and business operations', () => {
    const chatRouter = read('src/api/routes/chat.router.ts');
    const businessRouter = read('src/api/routes/business.router.ts');
    const callRouter = read('src/api/routes/call.router.ts');
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');

    assert.match(chatRouter, /routerPath\('requestPhoneNumber'\)/);
    assert.match(chatRouter, /routerPath\('sharePhoneNumber'\)/);
    assert.match(chatRouter, /routerPath\('fetchBlocklist'\)/);
    assert.match(chatRouter, /routerPath\('fetchDisappearingDuration'\)/);
    assert.match(chatRouter, /routerPath\('fetchAccountReachoutTimelock'\)/);
    assert.match(chatRouter, /routerPath\('fetchNewChatMessageCap'\)/);
    assert.match(businessRouter, /routerPath\('updateBussinesProfile'\)/);
    assert.match(businessRouter, /routerPath\('productCreate'\)/);
    assert.match(callRouter, /routerPath\('createCallLink'\)/);
    assert.match(baileys, /requestPhoneNumber: true/);
    assert.match(baileys, /sharePhoneNumber: true/);
    assert.match(baileys, /fetchBlocklist\(\)/);
    assert.match(baileys, /fetchDisappearingDuration\(\.\.\.jids\)/);
    assert.match(baileys, /fetchAccountReachoutTimelock\(\)/);
    assert.match(baileys, /fetchNewChatMessageCap\(\)/);
    assert.match(baileys, /addOrEditQuickReply\(data\)/);
    assert.match(baileys, /getAgents\(\)/);
    assert.match(baileys, /assignChat\(/);
    assert.match(baileys, /unassignChat\(/);
    assert.match(baileys, /productCreate\(/);
    assert.match(baileys, /productUpdate\(/);
    assert.match(baileys, /productDelete\(/);
    assert.match(baileys, /getOrderDetails\(/);
    assert.match(baileys, /updateBussinesProfile\(data\)/);
    assert.match(baileys, /updateCoverPhoto\(/);
    assert.match(baileys, /createCallLink\(data\.type, data\.event, data\.timeoutMs\)/);
  });

  it('validates catalog, business profile and call link payloads', () => {
    assert.equal(
      validate(
        {
          name: 'Tea',
          description: 'Green',
          price: 10,
          currency: 'BRL',
          images: ['https://example.com/tea.jpg'],
        },
        productCreateSchema,
      ).valid,
      true,
    );
    assert.equal(validate({ description: 'Open today' }, updateBussinesProfileSchema).valid, true);
    assert.equal(validate({ type: 'video', event: { startTime: 1790000000 } }, createCallLinkSchema).valid, true);
    assert.equal(validate({ type: 'screen' }, createCallLinkSchema).valid, false);
  });
});

describe('Baileys 7.2.4 event forwarding', () => {
  it('registers new events as opt-in webhook subscriptions', () => {
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    const expected = [
      'GROUP_JOIN_REQUEST',
      'NEWSLETTER_REACTION',
      'NEWSLETTER_VIEW',
      'NEWSLETTER_PARTICIPANTS_UPDATE',
      'NEWSLETTER_SETTINGS_UPDATE',
      'BLOCKLIST_SET',
      'BLOCKLIST_UPDATE',
      'LID_MAPPING_UPDATE',
      'MESSAGE_CAPPING_UPDATE',
      'MESSAGING_HISTORY_STATUS',
      'AGENT_UPDATE',
      'CHAT_ASSIGNMENT_UPDATE',
    ];

    for (const event of expected) {
      assert.equal(EventController.events.includes(event), true, event);
    }

    assert.equal(Events.GROUP_JOIN_REQUEST, 'group.join-request');
    assert.equal(Events.NEWSLETTER_REACTION, 'newsletter.reaction');
    assert.equal(Events.BLOCKLIST_UPDATE, 'blocklist.update');
    assert.equal(Events.LID_MAPPING_UPDATE, 'lid-mapping.update');
    assert.equal(Events.MESSAGE_CAPPING_UPDATE, 'message-capping.update');
    assert.equal(Events.MESSAGING_HISTORY_STATUS, 'messaging-history.status');
    assert.equal(Events.AGENT_UPDATE, 'agent.update');
    assert.equal(Events.CHAT_ASSIGNMENT_UPDATE, 'chat-assignment.update');

    assert.match(baileys, /events\['group\.join-request'\]/);
    assert.match(baileys, /events\['newsletter\.reaction'\]/);
    assert.match(baileys, /events\['newsletter\.view'\]/);
    assert.match(baileys, /events\['newsletter-participants\.update'\]/);
    assert.match(baileys, /events\['newsletter-settings\.update'\]/);
    assert.match(baileys, /events\['blocklist\.set'\]/);
    assert.match(baileys, /events\['blocklist\.update'\]/);
    assert.match(baileys, /events\['lid-mapping\.update'\]/);
    assert.match(baileys, /events\['message-capping\.update'\]/);
    assert.match(baileys, /events\['messaging-history\.status'\]/);
    assert.match(baileys, /events\['agent\.update'\]/);
    assert.match(baileys, /events\['chat-assignment\.update'\]/);
  });
});

describe('non-Baileys channels and license wall', () => {
  it('returns method-not-available errors on Meta and Evolution channels', () => {
    const meta = read('src/api/integrations/channel/meta/whatsapp.business.service.ts');
    const evolution = read('src/api/integrations/channel/evolution/evolution.channel.service.ts');

    assert.match(meta, /public async communityCreate\(\) \{\n    throw new BadRequestException\('Method not available on WhatsApp Business API'\)/);
    assert.match(evolution, /public async newsletterCreate\(\) \{\n    throw new BadRequestException\('Method not available on Evolution Channel'\)/);
    assert.match(meta, /public async createCallLink\(\)/);
    assert.match(evolution, /public async updateBussinesProfile\(\)/);
  });

  it('does not add LICENSE_REQUIRED or /license routes', () => {
    const index = read('src/api/routes/index.router.ts');
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    assert.equal(index.includes('LICENSE_REQUIRED'), false);
    assert.equal(index.includes('/license'), false);
    assert.equal(baileys.includes('LICENSE_REQUIRED'), false);
  });
});
