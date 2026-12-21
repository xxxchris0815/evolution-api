import { Logger } from '@config/logger.config';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { spawn } from 'child_process';
import { accessSync, constants, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';

const logger = new Logger('ChatwootAudio');

export const SYSTEM_FFMPEG = '/usr/bin/ffmpeg';
export const WHATSAPP_PTT_MIME = 'audio/ogg; codecs=opus';
export const CHATWOOT_M4A_MIME = 'audio/mp4';

const MAX_PARALLEL_TRANSCODES = 2;
const TRANSCODE_TIMEOUT_MS = 30_000;

const AUDIO_EXTENSIONS = new Set(['.ogg', '.oga', '.opus', '.mp3', '.wav', '.m4a', '.aac', '.mpga', '.mpeg']);

export type AudioContainer = 'ogg' | 'webm' | 'mp4' | 'wav' | 'mp3' | 'aac' | 'unknown';
export type ChatwootMediaKind = 'audio' | 'image' | 'video' | 'document';
export type EncoderName = 'libopus' | 'aac' | 'libmp3lame';

export type EncoderAvailability = Record<EncoderName, boolean>;

export type TranscodedAudio = {
  buffer: Buffer;
  mimetype: string;
  filename: string;
};

export type IncomingChatwootAudioPlan = {
  mode: 'transcode' | 'passthrough';
  filename: string;
  contentType: string;
};

export type ChatwootAttachmentLike = {
  file_type?: string | null;
  data_url?: string | null;
  file_url?: string | null;
  content_type?: string | null;
  mime_type?: string | null;
};

type FfmpegResolveOptions = {
  env?: NodeJS.ProcessEnv;
  isExecutable?: (filePath: string) => boolean;
  platform?: NodeJS.Platform;
};

let activeTranscodes = 0;
const transcodeWaiters: Array<() => void> = [];
let encoderProbe: Promise<EncoderAvailability> | null = null;

function isExecutableFile(filePath: string): boolean {
  try {
    accessSync(filePath, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Prefer the distro ffmpeg inside the Evolution image (`/usr/bin/ffmpeg` when
 * `DOCKER_ENV=true` or the binary is executable on Linux). Otherwise use the
 * binary shipped by `@ffmpeg-installer/ffmpeg`.
 */
export function resolveFfmpegBinary(options?: FfmpegResolveOptions): string {
  const env = options?.env ?? process.env;
  const canExecute = options?.isExecutable ?? isExecutableFile;
  const platform = options?.platform ?? process.platform;
  const systemReady = canExecute(SYSTEM_FFMPEG);
  const preferSystem = systemReady && (env.DOCKER_ENV === 'true' || platform === 'linux');

  if (preferSystem) {
    return SYSTEM_FFMPEG;
  }

  const installed = ffmpegInstaller?.path;
  if (!installed) {
    throw new Error('ffmpeg binary was not found. Install ffmpeg or add @ffmpeg-installer/ffmpeg.');
  }
  return installed;
}

export function readEncoderAvailability(ffmpegOutput: string): EncoderAvailability {
  const found: EncoderAvailability = { libopus: false, aac: false, libmp3lame: false };
  for (const line of ffmpegOutput.split('\n')) {
    const parts = line.trim().split(/\s+/);
    const name = parts[1];
    if (name === 'libopus' || name === 'aac' || name === 'libmp3lame') {
      found[name] = true;
    }
  }
  return found;
}

export function assertEncoderPresent(availability: EncoderAvailability, encoder: EncoderName, binary: string): void {
  if (!availability[encoder]) {
    throw new Error(
      `Required ffmpeg encoder "${encoder}" is not available in ${binary}. ` +
        'Refusing to send a raw or mislabeled audio file.',
    );
  }
}

function runFfmpeg(args: string[], binary = resolveFfmpegBinary()): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let settled = false;

    const finish = (error?: Error, result?: { stdout: string; stderr: string }) => {
      if (settled) return;
      settled = true;
      if (error) reject(error);
      else resolve(result);
    };

    child.stdout?.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr?.on('data', (chunk) => {
      stderr += chunk.toString();
      if (stderr.length > 16000) stderr = stderr.slice(-8000);
    });
    child.on('error', (error) => finish(error));
    child.on('close', (code) => {
      if (code === 0) finish(undefined, { stdout, stderr });
      else finish(new Error(`ffmpeg exited with code ${code}: ${stderr.slice(-1500)}`));
    });
  });
}

/** Lazy one-time probe of libopus, aac and libmp3lame. Safe to call at startup. */
export function verifyFfmpegEncoders(): Promise<EncoderAvailability> {
  if (!encoderProbe) {
    encoderProbe = (async () => {
      const binary = resolveFfmpegBinary();
      const { stdout, stderr } = await runFfmpeg(['-hide_banner', '-encoders'], binary);
      const availability = readEncoderAvailability(`${stdout}\n${stderr}`);
      logger.info(
        `ffmpeg ${binary} encoders: libopus=${availability.libopus} aac=${availability.aac} libmp3lame=${availability.libmp3lame}`,
      );
      return availability;
    })().catch((error) => {
      encoderProbe = null;
      throw error;
    });
  }
  return encoderProbe;
}

async function requireEncoder(encoder: EncoderName): Promise<void> {
  const availability = await verifyFfmpegEncoders();
  assertEncoderPresent(availability, encoder, resolveFfmpegBinary());
}

function acquireTranscodeSlot(): Promise<void> {
  if (activeTranscodes < MAX_PARALLEL_TRANSCODES) {
    activeTranscodes += 1;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    transcodeWaiters.push(() => {
      activeTranscodes += 1;
      resolve();
    });
  });
}

function releaseTranscodeSlot(): void {
  activeTranscodes = Math.max(0, activeTranscodes - 1);
  const next = transcodeWaiters.shift();
  if (next) next();
}

async function withTranscodeSlot<T>(job: () => Promise<T>): Promise<T> {
  await acquireTranscodeSlot();
  try {
    return await job();
  } finally {
    releaseTranscodeSlot();
  }
}

/**
 * Transcode via temp files. Fragmented MP4 on stdout is not seekable and
 * breaks `-movflags +faststart`, so every job writes a real output file.
 */
async function transcodeBuffer(input: Buffer, outputArgs: string[], extension: string): Promise<Buffer> {
  if (!input?.length) {
    throw new Error('Cannot transcode an empty audio payload');
  }

  return withTranscodeSlot(async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'evo-cw-audio-'));
    const inputPath = path.join(dir, 'input.bin');
    const outputPath = path.join(dir, `output.${extension}`);
    writeFileSync(inputPath, input);

    try {
      await new Promise<void>((resolve, reject) => {
        const binary = resolveFfmpegBinary();
        const child = spawn(
          binary,
          ['-y', '-hide_banner', '-loglevel', 'error', '-nostdin', '-i', inputPath, ...outputArgs, outputPath],
          { stdio: ['ignore', 'ignore', 'pipe'] },
        );
        let stderr = '';
        let settled = false;
        const timer = setTimeout(() => {
          child.kill('SIGKILL');
          finish(new Error(`ffmpeg transcode timed out after ${TRANSCODE_TIMEOUT_MS}ms`));
        }, TRANSCODE_TIMEOUT_MS);

        const finish = (error?: Error) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (error) reject(error);
          else resolve();
        };

        child.stderr?.on('data', (chunk) => {
          stderr += chunk.toString();
          if (stderr.length > 16000) stderr = stderr.slice(-8000);
        });
        child.on('error', (error) => finish(error));
        child.on('close', (code) => {
          if (code === 0) finish();
          else finish(new Error(`ffmpeg exited with code ${code}: ${stderr.slice(-1500)}`));
        });
      });

      return readFileSync(outputPath);
    } finally {
      try {
        rmSync(dir, { recursive: true, force: true });
      } catch (error) {
        logger.warn(`Failed to remove ffmpeg temp dir ${dir}: ${error?.message || error}`);
      }
    }
  });
}

/** Any browser recording → WhatsApp PTT (OGG/Opus mono, 48 kHz, 20 ms, voip). */
export async function transcodeToWhatsAppPtt(input: Buffer, filename = 'voice.ogg'): Promise<TranscodedAudio> {
  await requireEncoder('libopus');
  const buffer = await transcodeBuffer(
    input,
    [
      '-vn',
      '-ar',
      '48000',
      '-ac',
      '1',
      '-c:a',
      'libopus',
      '-b:a',
      '64k',
      '-application',
      'voip',
      '-frame_duration',
      '20',
      '-f',
      'ogg',
    ],
    'ogg',
  );
  return { buffer, mimetype: WHATSAPP_PTT_MIME, filename };
}

/** WhatsApp voice note → MP4/M4A AAC that Safari, iOS, Chrome and Firefox can play. */
export async function transcodeToChatwootM4a(input: Buffer, messageId?: string): Promise<TranscodedAudio> {
  await requireEncoder('aac');
  const safeId = (messageId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = safeId ? `${safeId}.m4a` : 'voice.m4a';
  const buffer = await transcodeBuffer(
    input,
    ['-vn', '-c:a', 'aac', '-b:a', '64k', '-ar', '48000', '-ac', '1', '-movflags', '+faststart', '-f', 'mp4'],
    'm4a',
  );
  return { buffer, mimetype: CHATWOOT_M4A_MIME, filename };
}

export function extensionOf(urlOrName?: string | null): string {
  if (!urlOrName) return '';
  try {
    const clean = decodeURIComponent(urlOrName.split('?')[0].split('#')[0]);
    return path.extname(clean).toLowerCase();
  } catch {
    return path.extname(urlOrName.split('?')[0]).toLowerCase();
  }
}

export function attachmentUrl(attachment: ChatwootAttachmentLike | string | null | undefined): string {
  if (!attachment) return '';
  if (typeof attachment === 'string') return attachment;
  return attachment.data_url || attachment.file_url || '';
}

export function isLikelyChatwootAudioAttachment(attachment: ChatwootAttachmentLike | string): boolean {
  if (typeof attachment === 'string') {
    return AUDIO_EXTENSIONS.has(extensionOf(attachment));
  }
  if ((attachment?.file_type || '').toLowerCase() === 'audio') return true;
  return AUDIO_EXTENSIONS.has(extensionOf(attachmentUrl(attachment)));
}

export function detectAudioContainer(buffer?: Buffer | null): AudioContainer {
  if (!buffer || buffer.length < 3) return 'unknown';
  if (buffer.length >= 4 && buffer.subarray(0, 4).toString('ascii') === 'OggS') return 'ogg';
  if (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) return 'webm';
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WAVE'
  ) {
    return 'wav';
  }
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') return 'mp4';
  if (buffer.subarray(0, 3).toString('ascii') === 'ID3') return 'mp3';
  if (buffer.length >= 2 && buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0) {
    const layer = (buffer[1] >> 1) & 0x03;
    return layer === 0 ? 'aac' : 'mp3';
  }
  return 'unknown';
}

function readFtypBrand(buffer?: Buffer | null): string {
  if (!buffer || buffer.length < 12) return '';
  return buffer.subarray(8, 12).toString('ascii');
}

function meaningfulMime(mime?: string | null): string {
  return (mime || '').split(';')[0].trim().toLowerCase();
}

/**
 * Classify a Chatwoot attachment.
 * Order is mandatory: file_type, then HTTP Content-Type, then magic bytes, then the URL extension.
 * Chrome microphone clips are `file_type: audio` + `.webm` and must stay audio, never video/webm.
 */
export function classifyChatwootAttachment(input: {
  fileType?: string | null;
  contentType?: string | null;
  url?: string | null;
  magic?: Buffer | null;
}): ChatwootMediaKind {
  const fileType = (input.fileType || '').toLowerCase();
  if (fileType === 'audio') return 'audio';
  if (fileType === 'image') return 'image';
  if (fileType === 'video') return 'video';

  const mime = meaningfulMime(input.contentType);
  if (mime && mime !== 'application/octet-stream' && mime !== 'binary/octet-stream') {
    if (mime.startsWith('audio/') || mime === 'application/ogg') return 'audio';
    if (mime.startsWith('image/')) return 'image';
    if (mime.startsWith('video/')) return 'video';
  }

  const detected = detectAudioContainer(input.magic);
  if (detected === 'ogg' || detected === 'mp3' || detected === 'wav' || detected === 'aac') return 'audio';
  if (detected === 'mp4' && /^m4a|^m4b|^mp4a/i.test(readFtypBrand(input.magic))) return 'audio';

  const ext = extensionOf(input.url);
  if (AUDIO_EXTENSIONS.has(ext)) return 'audio';
  if (ext === '.webm') return 'video';
  if (['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'].includes(ext)) return 'image';
  if (['.mp4', '.mov', '.mkv', '.avi'].includes(ext)) return 'video';
  return 'document';
}

function isAlreadyPlayerSafe(mimetype: string, filename: string, ptt: boolean): boolean {
  if (ptt) return false;
  const ext = filename.toLowerCase();
  if (ext.endsWith('.mp3') || ext.endsWith('.m4a')) return true;
  const mime = mimetype.toLowerCase();
  if (mime.includes('mpeg') || mime.includes('mp3')) return true;
  if (mime.includes('mp4') || mime.includes('m4a') || mime.includes('aac')) return true;
  return false;
}

function normalizePassthroughFilename(filename: string, mimetype: string): string {
  if (/\.oga$/i.test(filename)) {
    return filename.replace(/\.oga$/i, '.ogg');
  }
  const mime = mimetype.toLowerCase();
  if ((mime.includes('ogg') || mime.includes('opus')) && !/\.ogg$/i.test(filename)) {
    const base = filename.replace(/\.[^.]+$/, '') || 'voice';
    return `${base}.ogg`;
  }
  return filename;
}

function normalizePassthroughContentType(filename: string, mimetype: string): string {
  if (mimetype) return mimetype;
  if (/\.ogg$/i.test(filename)) return 'audio/ogg';
  if (/\.mp3$/i.test(filename)) return 'audio/mpeg';
  if (/\.m4a$/i.test(filename)) return CHATWOOT_M4A_MIME;
  return '';
}

/**
 * Decide how a WhatsApp audio message is uploaded to Chatwoot.
 * PTT / OGG / Opus / WebM become `voice.m4a` (`audio/mp4`) when transcoding is on.
 * MP3 and M4A stay as they are. With transcoding off, `.oga` is renamed to `.ogg`.
 */
export function planIncomingChatwootAudio(input: {
  transcodeEnabled: boolean;
  ptt?: boolean;
  mimetype?: string;
  filename: string;
  messageId?: string;
}): IncomingChatwootAudioPlan {
  const mimetype = input.mimetype || '';
  const ptt = input.ptt === true;
  const voiceLike = ptt || /ogg|opus|webm/i.test(mimetype);
  const safe = isAlreadyPlayerSafe(mimetype, input.filename, ptt);

  if (input.transcodeEnabled && voiceLike && !safe) {
    const safeId = (input.messageId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    return {
      mode: 'transcode',
      filename: safeId ? `${safeId}.m4a` : 'voice.m4a',
      contentType: CHATWOOT_M4A_MIME,
    };
  }

  const filename = normalizePassthroughFilename(input.filename, mimetype);
  return {
    mode: 'passthrough',
    filename,
    contentType: normalizePassthroughContentType(filename, mimetype),
  };
}

/** Apply the incoming-voice plan, including the M4A transcode and a passthrough fallback. */
export async function buildIncomingChatwootAudioUpload(input: {
  transcodeEnabled: boolean;
  ptt?: boolean;
  mimetype?: string;
  filename: string;
  messageId?: string;
  buffer: Buffer;
}): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
  const plan = planIncomingChatwootAudio(input);
  if (plan.mode !== 'transcode') {
    return { buffer: input.buffer, filename: plan.filename, contentType: plan.contentType };
  }

  try {
    const transcoded = await transcodeToChatwootM4a(input.buffer, input.messageId);
    return { buffer: transcoded.buffer, filename: transcoded.filename, contentType: transcoded.mimetype };
  } catch (error) {
    logger.error(
      `Failed to transcode WhatsApp voice note to M4A: ${error?.message || error}. Sending the original audio.`,
    );
    const fallback = planIncomingChatwootAudio({ ...input, transcodeEnabled: false });
    return { buffer: input.buffer, filename: fallback.filename, contentType: fallback.contentType };
  }
}
