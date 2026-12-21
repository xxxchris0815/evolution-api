import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { afterEach, describe, it, mock } from 'node:test';

import { ChatwootService } from '../../src/api/integrations/chatbot/chatwoot/services/chatwoot.service';
import {
  assertEncoderPresent,
  buildIncomingChatwootAudioUpload,
  CHATWOOT_M4A_MIME,
  classifyChatwootAttachment,
  detectAudioContainer,
  planIncomingChatwootAudio,
  readEncoderAvailability,
  resolveFfmpegBinary,
  SYSTEM_FFMPEG,
  transcodeToWhatsAppPtt,
  verifyFfmpegEncoders,
  WHATSAPP_PTT_MIME,
} from '../../src/api/integrations/chatbot/chatwoot/utils/chatwoot-audio';
import {
  createWhatsAppMessageId,
  isChatwootEchoWebhook,
  OutboundIntegrationIds,
  outboundIntegrationIds,
  shouldForwardUpsertToChatwoot,
  shouldSkipFromMeDuplicate,
} from '../../src/api/integrations/chatbot/chatwoot/utils/outbound-integration-ids';
import axios from 'axios';

const hasFfmpeg = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;

function sineWav(seconds = 0.25): Buffer {
  const sampleRate = 48000;
  const samples = Math.floor(sampleRate * seconds);
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i++) {
    const value = Math.sin((2 * Math.PI * 440 * i) / sampleRate);
    data.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(value * 28000))), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

function probeAudio(filePath: string): { codec_name: string; channels: number; sample_rate: string } {
  const result = spawnSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-select_streams',
      'a:0',
      '-show_entries',
      'stream=codec_name,channels,sample_rate',
      '-of',
      'json',
      filePath,
    ],
    { encoding: 'utf8' },
  );
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return JSON.parse(result.stdout).streams[0];
}

function buildService(waInstances: Record<string, any>, prismaExtra: Record<string, any> = {}) {
  const cache = {
    has: mock.fn(async () => false),
    get: mock.fn(async () => null),
    set: mock.fn(async () => undefined),
    delete: mock.fn(async () => undefined),
  };

  return new ChatwootService(
    { waInstances } as any,
    {
      get: (key: string) => {
        if (key === 'CHATWOOT') return { ENABLED: true, MESSAGE_READ: false, VOICE_TRANSCODE: true, BOT_CONTACT: false };
        if (key === 'SERVER') return { URL: 'http://localhost:8080' };
        return {};
      },
    } as any,
    {
      message: { findFirst: mock.fn(async () => null), updateMany: mock.fn(async () => ({ count: 0 })) },
      $executeRaw: mock.fn(async () => 1),
      $queryRaw: mock.fn(async () => []),
      ...prismaExtra,
    } as any,
    cache as any,
  );
}

function speedUpWebhookDelay() {
  const realSetTimeout = global.setTimeout;
  mock.method(global, 'setTimeout', ((fn: any, ms?: number, ...args: any[]) => {
    const delay = ms === 500 ? 0 : ms;
    return realSetTimeout(fn, delay as number, ...args);
  }) as typeof setTimeout);
}

describe('Chatwoot attachment classification', () => {
  it('routes file_type audio + .webm to audio, and file_type video + .webm to video', () => {
    const webmUrl = 'https://chatwoot.example/rails/active_storage/blobs/mic.webm';
    assert.equal(
      classifyChatwootAttachment({ fileType: 'audio', contentType: 'video/webm', url: webmUrl }),
      'audio',
    );
    assert.equal(classifyChatwootAttachment({ fileType: 'video', contentType: 'video/webm', url: webmUrl }), 'video');
    assert.equal(classifyChatwootAttachment({ url: webmUrl }), 'video');
  });

  it('classifies ogg, mp3, wav, m4a and aac by extension', () => {
    for (const ext of ['.ogg', '.mp3', '.wav', '.m4a', '.aac']) {
      assert.equal(classifyChatwootAttachment({ url: `https://chatwoot.example/voice${ext}` }), 'audio', ext);
    }
  });

  it('classifies an extensionless URL from magic bytes before the missing extension', () => {
    const url = 'https://chatwoot.example/rails/active_storage/disk/abc123';
    const ogg = Buffer.from('OggS');
    const mp3 = Buffer.from('ID3fake');
    const wav = Buffer.alloc(12);
    wav.write('RIFF', 0);
    wav.write('WAVE', 8);
    const m4a = Buffer.alloc(16);
    m4a.writeUInt32BE(20, 0);
    m4a.write('ftyp', 4);
    m4a.write('M4A ', 8);
    const aac = Buffer.from([0xff, 0xf1, 0x50, 0x80]);

    assert.equal(detectAudioContainer(ogg), 'ogg');
    assert.equal(detectAudioContainer(mp3), 'mp3');
    assert.equal(detectAudioContainer(wav), 'wav');
    assert.equal(detectAudioContainer(m4a), 'mp4');
    assert.equal(detectAudioContainer(aac), 'aac');
    assert.equal(classifyChatwootAttachment({ url, contentType: 'application/octet-stream', magic: ogg }), 'audio');
    assert.equal(classifyChatwootAttachment({ url, magic: mp3 }), 'audio');
    assert.equal(classifyChatwootAttachment({ url, magic: wav }), 'audio');
    assert.equal(classifyChatwootAttachment({ url, magic: m4a }), 'audio');
    assert.equal(classifyChatwootAttachment({ url, magic: aac }), 'audio');
    assert.equal(classifyChatwootAttachment({ url, contentType: 'audio/webm' }), 'audio');
  });
});

describe('incoming WhatsApp voice upload plan', () => {
  it('plans voice.m4a / audio/mp4 when transcoding is enabled', () => {
    const plan = planIncomingChatwootAudio({
      transcodeEnabled: true,
      ptt: true,
      mimetype: 'audio/ogg; codecs=opus',
      filename: 'note.oga',
    });
    assert.equal(plan.mode, 'transcode');
    assert.equal(plan.filename, 'voice.m4a');
    assert.equal(plan.contentType, CHATWOOT_M4A_MIME);

    const withId = planIncomingChatwootAudio({
      transcodeEnabled: true,
      ptt: false,
      mimetype: 'audio/ogg; codecs=opus',
      filename: 'voice.ogg',
      messageId: '3EB0ABC',
    });
    assert.equal(withId.filename, '3EB0ABC.m4a');
    assert.equal(withId.contentType, 'audio/mp4');
  });

  it('passes MP3 and M4A through, and renames .oga when transcoding is off', () => {
    const mp3 = planIncomingChatwootAudio({
      transcodeEnabled: true,
      ptt: false,
      mimetype: 'audio/mpeg',
      filename: 'song.mp3',
    });
    assert.equal(mp3.mode, 'passthrough');
    assert.equal(mp3.filename, 'song.mp3');
    assert.equal(mp3.contentType, 'audio/mpeg');

    const m4a = planIncomingChatwootAudio({
      transcodeEnabled: true,
      ptt: false,
      mimetype: 'audio/mp4',
      filename: 'clip.m4a',
    });
    assert.equal(m4a.mode, 'passthrough');
    assert.equal(m4a.filename, 'clip.m4a');

    const oga = planIncomingChatwootAudio({
      transcodeEnabled: false,
      ptt: true,
      mimetype: 'audio/ogg; codecs=opus',
      filename: 'note.oga',
    });
    assert.equal(oga.mode, 'passthrough');
    assert.equal(oga.filename, 'note.ogg');
    assert.match(oga.contentType, /ogg/);
  });
});

describe('synchronous Chatwoot echo protection', () => {
  afterEach(() => {
    outboundIntegrationIds.clear();
    mock.restoreAll();
  });

  it('outboundIntegrationIds prevents a second Chatwoot sendData', () => {
    const sendData = mock.fn();
    const messageId = createWhatsAppMessageId();
    outboundIntegrationIds.register(messageId);

    const onUpsert = (id: string) => {
      if (shouldForwardUpsertToChatwoot(id)) sendData(id);
    };

    onUpsert(messageId);
    onUpsert(messageId);
    onUpsert('FROM-THE-PHONE');

    assert.equal(sendData.mock.callCount(), 1);
    assert.equal(sendData.mock.calls[0].arguments[0], 'FROM-THE-PHONE');
  });

  it('expires ids and caps the map so it cannot grow without bound', () => {
    const store = new OutboundIntegrationIds(1000, 2);
    store.register('a', 0);
    store.register('b', 0);
    store.register('c', 0);
    assert.equal(store.size, 2);
    assert.equal(store.has('a', 10), false);
    assert.equal(store.has('c', 10), true);
    assert.equal(store.has('c', 1000), false);
  });

  it('ignores a webhook whose source_id starts with WAID:', async () => {
    speedUpWebhookDelay();
    const textMessage = mock.fn(async () => ({ key: { id: 'should-not-send' } }));
    const audioWhatsapp = mock.fn(async () => ({ key: { id: 'should-not-send' } }));
    const service = buildService({
      inbox: { instanceId: 'inst-1', textMessage, audioWhatsapp },
    });
    (service as any).clientCw = async () => {
      (service as any).provider = { enabled: true, accountId: '1', signMsg: false, ignoreJids: [] };
      return {};
    };

    const base = {
      event: 'message_created',
      message_type: 'outgoing',
      private: false,
      content: 'hello from whatsapp',
      inbox: { id: 1, name: 'Inbox' },
      sender: { name: 'Agent' },
      conversation: {
        id: 9,
        meta: { sender: { identifier: '5511999999999' } },
        messages: [{ content: 'hello from whatsapp', attachments: [] }],
      },
    };

    const byBody = await service.receiveWebhook({ instanceName: 'inbox' } as any, { ...base, source_id: 'WAID:ABC123' });
    const byMessage = await service.receiveWebhook({ instanceName: 'inbox' } as any, {
      ...base,
      conversation: {
        ...base.conversation,
        messages: [{ content: 'hello', source_id: 'WAID:XYZ', attachments: [] }],
      },
    });

    assert.deepEqual(byBody, { message: 'bot' });
    assert.deepEqual(byMessage, { message: 'bot' });
    assert.equal(textMessage.mock.callCount(), 0);
    assert.equal(audioWhatsapp.mock.callCount(), 0);
    assert.equal(isChatwootEchoWebhook({ source_id: 'WAID:ABC123' }), true);
    assert.equal(shouldSkipFromMeDuplicate(true, 15), true);
    assert.equal(shouldSkipFromMeDuplicate(true, null), false);
    assert.equal(shouldSkipFromMeDuplicate(false, 15), false);
  });

  it('skips eventWhatsapp when fromMe already has a chatwootMessageId', async () => {
    const sendData = mock.fn(async () => ({ id: 2 }));
    const service = buildService(
      { inbox: { instanceId: 'inst-1' } },
      { $queryRaw: mock.fn(async () => [{ chatwootMessageId: 44, key: { id: 'MID' } }]) },
    );
    (service as any).sendData = sendData;
    (service as any).clientCw = async () => {
      (service as any).provider = { ignoreJids: [] };
      return {};
    };

    await service.eventWhatsapp('messages.upsert', { instanceName: 'inbox', instanceId: 'inst-1' } as any, {
      key: { fromMe: true, id: 'MID', remoteJid: '5511999999999@s.whatsapp.net' },
      message: { conversation: 'already mirrored' },
      messageType: 'conversation',
    });

    assert.equal(sendData.mock.callCount(), 0);
  });
});

describe('ffmpeg voice transcode', { skip: hasFfmpeg ? false : 'ffmpeg is not installed' }, () => {
  afterEach(() => {
    mock.restoreAll();
  });

  it('resolves /usr/bin/ffmpeg on Linux and falls back when it is missing', () => {
    assert.equal(
      resolveFfmpegBinary({ env: { DOCKER_ENV: 'true' }, isExecutable: (file) => file === SYSTEM_FFMPEG }),
      SYSTEM_FFMPEG,
    );
    const fallback = resolveFfmpegBinary({
      env: {},
      platform: 'win32',
      isExecutable: () => false,
    });
    assert.equal(typeof fallback, 'string');
    assert.notEqual(fallback, SYSTEM_FFMPEG);
  });

  it('throws a clear error when a required encoder is missing', () => {
    assert.throws(
      () => assertEncoderPresent({ libopus: false, aac: true, libmp3lame: true }, 'libopus', SYSTEM_FFMPEG),
      /libopus/,
    );
    const parsed = readEncoderAvailability(' A....D aac                  AAC\n A....D libopus              Opus\n');
    assert.equal(parsed.aac, true);
    assert.equal(parsed.libopus, true);
    assert.equal(parsed.libmp3lame, false);
  });

  it('transcodes browser audio to Opus PTT and WhatsApp PTT to M4A', async () => {
    const encoders = await verifyFfmpegEncoders();
    assert.equal(encoders.libopus, true);
    assert.equal(encoders.aac, true);

    const dir = mkdtempSync(join(tmpdir(), 'evo-cw-smoke-'));
    try {
      const wavPath = join(dir, 'tone.wav');
      const webmPath = join(dir, 'tone.webm');
      const mp3Path = join(dir, 'tone.mp3');
      writeFileSync(wavPath, sineWav(0.3));

      const webm = spawnSync(
        'ffmpeg',
        ['-y', '-hide_banner', '-loglevel', 'error', '-i', wavPath, '-c:a', 'libopus', webmPath],
        { encoding: 'utf8' },
      );
      assert.equal(webm.status, 0, webm.stderr);
      const mp3 = spawnSync(
        'ffmpeg',
        ['-y', '-hide_banner', '-loglevel', 'error', '-i', wavPath, '-c:a', 'libmp3lame', mp3Path],
        { encoding: 'utf8' },
      );
      assert.equal(mp3.status, 0, mp3.stderr);

      for (const source of [wavPath, webmPath, mp3Path]) {
        const ptt = await transcodeToWhatsAppPtt(readFileSync(source));
        assert.equal(ptt.mimetype, WHATSAPP_PTT_MIME);
        assert.equal(ptt.buffer.subarray(0, 4).toString('ascii'), 'OggS');
        const oggPath = join(dir, `${basename(source)}.ogg`);
        writeFileSync(oggPath, ptt.buffer);
        const oggInfo = probeAudio(oggPath);
        assert.equal(oggInfo.codec_name, 'opus');
        assert.equal(oggInfo.channels, 1);
        assert.equal(String(oggInfo.sample_rate), '48000');
      }

      const ogg = await transcodeToWhatsAppPtt(readFileSync(wavPath));
      const uploaded = await buildIncomingChatwootAudioUpload({
        transcodeEnabled: true,
        ptt: true,
        mimetype: 'audio/ogg; codecs=opus',
        filename: 'note.oga',
        buffer: ogg.buffer,
      });
      assert.equal(uploaded.filename, 'voice.m4a');
      assert.equal(uploaded.contentType, 'audio/mp4');
      const m4aPath = join(dir, 'voice.m4a');
      writeFileSync(m4aPath, uploaded.buffer);
      const m4aInfo = probeAudio(m4aPath);
      assert.equal(m4aInfo.codec_name, 'aac');
      assert.equal(m4aInfo.channels, 1);
      assert.equal(String(m4aInfo.sample_rate), '48000');

      const passed = await buildIncomingChatwootAudioUpload({
        transcodeEnabled: false,
        ptt: true,
        mimetype: 'audio/ogg; codecs=opus',
        filename: 'note.oga',
        buffer: ogg.buffer,
      });
      assert.equal(passed.filename, 'note.ogg');
      assert.equal(passed.buffer.equals(ogg.buffer), true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('sends Chatwoot microphone webm as PTT and keeps real webm video as video', async () => {
    const wav = sineWav(0.2);
    mock.method(axios, 'get', async () => ({
      data: wav,
      headers: { 'content-type': 'audio/webm' },
    }));

    const audioWhatsapp = mock.fn(async (data) => ({ key: { id: 'aud' }, ...data }));
    const textMessage = mock.fn(async (data) => ({ key: { id: 'txt' }, ...data }));
    const mediaMessage = mock.fn(async (data) => ({ key: { id: 'med' }, ...data }));
    const service = buildService({
      inbox: { instanceId: 'inst-1', audioWhatsapp, textMessage, mediaMessage },
    });
    const quoted = { key: { id: 'quoted-1', remoteJid: '5511@s.whatsapp.net', fromMe: false }, message: { conversation: 'orig' } };

    const sent = await service.sendAttachment(
      { audioWhatsapp, textMessage, mediaMessage },
      '5511999999999',
      { file_type: 'audio', data_url: 'https://chatwoot.example/mic.webm' },
      'segue o texto',
      { quoted } as any,
    );

    assert.equal(audioWhatsapp.mock.callCount(), 1);
    assert.equal(mediaMessage.mock.callCount(), 0);
    const audio = audioWhatsapp.mock.calls[0].arguments[0];
    assert.equal(audio.ptt, true);
    assert.equal(audio.encoding, false);
    assert.equal(audio.mimetype, WHATSAPP_PTT_MIME);
    assert.equal(audio.quoted, quoted);
    assert.equal(audioWhatsapp.mock.calls[0].arguments[1], null);
    assert.equal(audioWhatsapp.mock.calls[0].arguments[2], true);
    assert.equal(Buffer.from(audio.audio, 'base64').subarray(0, 4).toString('ascii'), 'OggS');
    assert.equal(sent.ptt, true);
    assert.equal(textMessage.mock.callCount(), 1);
    assert.equal(textMessage.mock.calls[0].arguments[0].text, 'segue o texto');
    assert.equal(textMessage.mock.calls[0].arguments[0].quoted, quoted);
    assert.equal(textMessage.mock.calls[0].arguments[1], true);

    audioWhatsapp.mock.resetCalls();
    mediaMessage.mock.resetCalls();
    await service.sendAttachment(
      { audioWhatsapp, textMessage, mediaMessage },
      '5511999999999',
      { file_type: 'video', data_url: 'https://chatwoot.example/clip.webm' },
      'legenda',
    );
    assert.equal(audioWhatsapp.mock.callCount(), 0);
    assert.equal(mediaMessage.mock.callCount(), 1);
    assert.equal(mediaMessage.mock.calls[0].arguments[0].mediatype, 'video');
    assert.equal(mediaMessage.mock.calls[0].arguments[0].caption, 'legenda');

    for (const ext of ['.ogg', '.mp3', '.wav', '.m4a', '.aac']) {
      audioWhatsapp.mock.resetCalls();
      mediaMessage.mock.resetCalls();
      await service.sendAttachment(
        { audioWhatsapp, textMessage, mediaMessage },
        '5511999999999',
        { data_url: `https://chatwoot.example/voice${ext}` },
      );
      assert.equal(audioWhatsapp.mock.callCount(), 1, ext);
      assert.equal(mediaMessage.mock.callCount(), 0, ext);
      assert.equal(audioWhatsapp.mock.calls[0].arguments[0].mimetype, WHATSAPP_PTT_MIME);
    }

    audioWhatsapp.mock.resetCalls();
    mock.method(axios, 'get', async () => ({
      data: wav,
      headers: { 'content-type': 'application/octet-stream' },
    }));
    await service.sendAttachment(
      { audioWhatsapp, textMessage, mediaMessage },
      '5511999999999',
      { data_url: 'https://chatwoot.example/rails/active_storage/disk/no-ext' },
    );
    assert.equal(audioWhatsapp.mock.callCount(), 1);
    assert.equal(audioWhatsapp.mock.calls[0].arguments[0].ptt, true);
  });
});
