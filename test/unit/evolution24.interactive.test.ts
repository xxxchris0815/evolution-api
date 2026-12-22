import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { proto } from 'baileys';
import { validate } from 'jsonschema';

import {
  buildInteractiveBizNode,
  buildListBizNode,
  toNativeFlowButton,
} from '../../src/api/integrations/channel/whatsapp/helpers/interactiveMessage.helper';
import { createJid } from '../../src/utils/createJid';
import { hashPollOption, normalizePollEncKey, optionNamesFromPollSelection } from '../../src/utils/pollVote';
import { looksLikeWhatsAppUsername } from '../../src/utils/whatsappUsername';
import { fetchLidSchema, markMessageAsPlayedSchema } from '../../src/validate/chat.schema';
import { updateMemberAddModeSchema } from '../../src/validate/group.schema';
import { carouselMessageSchema, decryptPollVoteSchema, listMessageSchema } from '../../src/validate/message.schema';

const read = (relativePath: string) => readFileSync(join(process.cwd(), relativePath), 'utf8');

describe('interactive buttons and lists', () => {
  it('builds the native-flow biz node used by sendButtons and sendCarousel', () => {
    const node = buildInteractiveBizNode();
    assert.equal(node.tag, 'biz');
    const interactive = Array.isArray(node.content) ? node.content[0] : undefined;
    assert.equal(interactive?.tag, 'interactive');
    assert.equal(interactive?.attrs?.type, 'native_flow');
    const nativeFlow = Array.isArray(interactive?.content) ? interactive.content[0] : undefined;
    assert.equal(nativeFlow?.tag, 'native_flow');
    assert.equal(nativeFlow?.attrs?.name, 'mixed');
  });

  it('builds the list biz node used by sendList', () => {
    const node = buildListBizNode();
    assert.equal(node.tag, 'biz');
    const list = Array.isArray(node.content) ? node.content[0] : undefined;
    assert.equal(list?.tag, 'list');
    assert.equal(list?.attrs?.type, 'product_list');
  });

  it('sends interactive buttons without a viewOnceMessage wrapper and relays the biz node', () => {
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    const buttonStart = baileys.indexOf('public async buttonMessage');
    const buttonEnd = baileys.indexOf('public async locationMessage');
    const buttonMessage = baileys.slice(buttonStart, buttonEnd);

    assert.equal(buttonMessage.includes('viewOnceMessage'), false);
    assert.match(buttonMessage, /interactiveMessage:/);
    assert.match(buttonMessage, /buildInteractiveBizNode\(\)/);
    assert.match(baileys, /message\['interactiveMessage'\] \|\| message\['listMessage'\]/);
    assert.match(baileys, /additionalNodes\?\.length \? \{ additionalNodes \}/);
  });

  it('sends lists as SINGLE_SELECT while keeping the existing payload shape', () => {
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    const listStart = baileys.indexOf('public async listMessage');
    const listEnd = baileys.indexOf('public async carouselMessage');
    const listMessage = baileys.slice(listStart, listEnd);

    assert.match(listMessage, /ListType\.SINGLE_SELECT/);
    assert.equal(listMessage.includes('listType: 2'), false);
    assert.match(listMessage, /buildListBizNode\(\)/);
    assert.equal(proto.Message.ListMessage.ListType.SINGLE_SELECT, 1);

    const valid = validate(
      {
        number: '5511999999999',
        title: 'Menu',
        footerText: 'Pick one',
        buttonText: 'Open',
        sections: [{ title: 'A', rows: [{ title: 'Row', rowId: 'r1' }] }],
      },
      listMessageSchema,
    );
    assert.equal(valid.valid, true, JSON.stringify(valid.errors));
  });
});

describe('sendCarousel', () => {
  it('registers the route, controller and Baileys implementation', () => {
    const router = read('src/api/routes/sendMessage.router.ts');
    const controller = read('src/api/controllers/sendMessage.controller.ts');
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');

    assert.match(router, /routerPath\('sendCarousel'\)/);
    assert.match(router, /schema: carouselMessageSchema/);
    assert.match(controller, /carouselMessage\(data\)/);
    assert.match(baileys, /public async carouselMessage/);
    assert.match(baileys, /carouselMessage: \{ cards, messageVersion: 1 \}/);
    assert.match(baileys, /buildInteractiveBizNode\(\)/);
  });

  it('validates carousel cards and native-flow buttons', () => {
    const valid = validate(
      {
        number: '5511999999999',
        body: 'Offers',
        cards: [
          {
            body: 'Card 1',
            buttons: [{ type: 'reply', displayText: 'Yes', id: 'yes' }],
          },
        ],
      },
      carouselMessageSchema,
    );
    assert.equal(valid.valid, true, JSON.stringify(valid.errors));

    const missingCards = validate({ number: '5511999999999', body: 'Offers' }, carouselMessageSchema);
    assert.equal(missingCards.valid, false);

    const reply = toNativeFlowButton(
      { type: 'reply', displayText: 'Yes', id: 'yes' },
      { generateRandomId: () => 'abc', mapKeyType: new Map() },
    );
    assert.equal(reply.name, 'quick_reply');
    assert.match(reply.buttonParamsJson, /"id":"yes"/);
  });
});

describe('markMessageAsPlayed, fetchLid and getPollVote', () => {
  it('registers chat routes and Baileys methods', () => {
    const router = read('src/api/routes/chat.router.ts');
    const controller = read('src/api/controllers/chat.controller.ts');
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');

    assert.match(router, /routerPath\('markMessageAsPlayed'\)/);
    assert.match(router, /routerPath\('fetchLid'\)/);
    assert.match(router, /routerPath\('getPollVote'\)/);
    assert.match(controller, /markMessageAsPlayed\(data\)/);
    assert.match(controller, /getLid\(data\.number\)/);
    assert.match(controller, /baileysDecryptPollVote/);
    assert.match(baileys, /sendReceipts\(keys, 'played'\)/);
    assert.match(baileys, /lidMapping\.getLIDForPN/);
    assert.match(baileys, /decryptPollVote\(/);
  });

  it('validates played-message, LID and poll-vote payloads', () => {
    assert.equal(
      validate(
        { playedMessages: [{ id: 'ABC', fromMe: false, remoteJid: '5511999999999@s.whatsapp.net' }] },
        markMessageAsPlayedSchema,
      ).valid,
      true,
    );
    assert.equal(validate({ number: '5511999999999' }, fetchLidSchema).valid, true);
    assert.equal(validate({ number: '' }, fetchLidSchema).valid, false);
    assert.equal(
      validate({ message: { key: { id: 'POLL1' } }, remoteJid: '5511999999999@s.whatsapp.net' }, decryptPollVoteSchema)
        .valid,
      true,
    );
    assert.equal(validate({ remoteJid: '5511999999999@s.whatsapp.net' }, decryptPollVoteSchema).valid, false);
  });

  it('normalizes poll encryption keys and maps vote hashes to option names', () => {
    const raw = Buffer.alloc(32, 7);
    assert.deepEqual(normalizePollEncKey(raw.toString('base64')), raw);
    assert.deepEqual(normalizePollEncKey({ type: 'Buffer', data: [...raw] }), raw);

    const options = [{ optionName: 'Pizza' }, { optionName: 'Sushi' }];
    const selected = optionNamesFromPollSelection(options, [hashPollOption('Sushi')]);
    assert.deepEqual(selected, ['Sushi']);
    assert.deepEqual(optionNamesFromPollSelection(options, ['Pizza']), ['Pizza']);
  });
});

describe('syncLabels and updateMemberAddMode', () => {
  it('registers label and group endpoints', () => {
    const labels = read('src/api/routes/label.router.ts');
    const groups = read('src/api/routes/group.router.ts');
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');

    assert.match(labels, /routerPath\('syncLabels'\)/);
    assert.match(groups, /routerPath\('updateMemberAddMode'\)/);
    assert.match(baileys, /resyncAppState\(\['regular'\], true\)/);
    assert.match(baileys, /groupMemberAddMode\(update\.groupJid, update\.mode\)/);
    assert.match(baileys, /collectLabelAssociationSnapshot/);
  });

  it('accepts admin_add and all_member_add only', () => {
    assert.equal(
      validate({ groupJid: '120363012345678901@g.us', mode: 'admin_add' }, updateMemberAddModeSchema).valid,
      true,
    );
    assert.equal(
      validate({ groupJid: '120363012345678901@g.us', mode: 'all_member_add' }, updateMemberAddModeSchema).valid,
      true,
    );
    assert.equal(validate({ groupJid: '120363012345678901@g.us', mode: 'owner' }, updateMemberAddModeSchema).valid, false);
  });
});

describe('channels and newsletter JIDs', () => {
  it('registers findChannels and keeps @newsletter JIDs intact', () => {
    const router = read('src/api/routes/chat.router.ts');
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');

    assert.match(router, /routerPath\('findChannels'\)/);
    assert.match(baileys, /public async fetchChannels/);
    assert.match(baileys, /isJidNewsletter\(jid\)/);
    assert.match(baileys, /isJidNewsletter\(isWA\.jid\)/);

    assert.equal(createJid('120363012345678901@newsletter'), '120363012345678901@newsletter');
    assert.equal(createJid('5511999999999'), '5511999999999@s.whatsapp.net');
    assert.equal(createJid('120363012345678901@g.us'), '120363012345678901@g.us');
    assert.equal(createJid('123456789012345@lid'), '123456789012345@lid');
    assert.equal(looksLikeWhatsAppUsername('120363012345678901@newsletter'), false);
    assert.equal(looksLikeWhatsAppUsername('evolution.api'), true);
  });
});

describe('license wall is not introduced', () => {
  it('does not add LICENSE_REQUIRED or /license routes', () => {
    const index = read('src/api/routes/index.router.ts');
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    assert.equal(index.includes('LICENSE_REQUIRED'), false);
    assert.equal(index.includes('/license'), false);
    assert.equal(baileys.includes('LICENSE_REQUIRED'), false);
  });
});
