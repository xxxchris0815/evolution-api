import { proto, WAMediaUpload } from 'baileys';
import { isBase64, isURL } from 'class-validator';

const DATA_URI_PREFIX = /^data:[^;]+;base64,/;

export function toWaMediaUpload(media: string): WAMediaUpload {
  if (!media || typeof media !== 'string') {
    throw new Error('Media must be a URL or base64 string');
  }

  if (isURL(media)) {
    return { url: media };
  }

  const payload = media.replace(DATA_URI_PREFIX, '');
  if (!isBase64(payload) && !DATA_URI_PREFIX.test(media)) {
    throw new Error('Media must be a URL or base64 string');
  }

  return Buffer.from(payload, 'base64');
}

export function toWaMediaUploadList(images: string[]): WAMediaUpload[] {
  return images.map((image) => toWaMediaUpload(image));
}

export function resolvePinInChatType(type: string | number): proto.PinInChat.Type {
  if (type === proto.PinInChat.Type.PIN_FOR_ALL || type === 'PIN_FOR_ALL' || type === 'pin' || type === 1) {
    return proto.PinInChat.Type.PIN_FOR_ALL;
  }

  if (type === proto.PinInChat.Type.UNPIN_FOR_ALL || type === 'UNPIN_FOR_ALL' || type === 'unpin' || type === 2) {
    return proto.PinInChat.Type.UNPIN_FOR_ALL;
  }

  throw new Error('type must be PIN_FOR_ALL or UNPIN_FOR_ALL');
}

export const PIN_DURATIONS = [86400, 604800, 2592000] as const;

export function isPinDuration(time: unknown): time is (typeof PIN_DURATIONS)[number] {
  return time === 86400 || time === 604800 || time === 2592000;
}
