import { createHash } from 'crypto';
import { Readable, Transform } from 'stream';

export const S3_ROOT_PREFIX = 'evolution-api';
export const DEDUPE_LOGICAL_PREFIX = 'blobs/sha256';
export const DEDUPE_OBJECT_PREFIX = `${S3_ROOT_PREFIX}/${DEDUPE_LOGICAL_PREFIX}/`;

const SHA256_HEX = /^[0-9a-f]{64}$/;
const DEDUPE_LOGICAL_NAME = /^blobs\/sha256\/([0-9a-f]{2})\/([0-9a-f]{64})$/;
const DEDUPE_OBJECT_NAME = /^evolution-api\/blobs\/sha256\/([0-9a-f]{2})\/([0-9a-f]{64})$/;

export type MediaReference = {
  fileName?: string | null;
  contentHash?: string | null;
};

export type StoredMediaObject = {
  fileName: string;
  contentHash: string | null;
  uploaded: boolean;
};

export type MediaObjectStore = {
  exists: (objectKey: string) => Promise<boolean>;
  put: (objectKey: string, buffer: Buffer, contentType: string) => Promise<void>;
};

export function sha256Hex(buffer: Buffer): string {
  return createHash('sha256').update(buffer).digest('hex');
}

export function isSha256Hex(value: string | null | undefined): value is string {
  return typeof value === 'string' && SHA256_HEX.test(value);
}

export function blobLogicalName(contentHash: string): string {
  const hash = contentHash.toLowerCase();
  if (!isSha256Hex(hash)) {
    throw new Error('Invalid SHA-256 content hash');
  }
  return `${DEDUPE_LOGICAL_PREFIX}/${hash.slice(0, 2)}/${hash}`;
}

export function blobObjectKey(contentHash: string): string {
  return `${S3_ROOT_PREFIX}/${blobLogicalName(contentHash)}`;
}

export function isDedupeLogicalName(fileName: string | null | undefined): boolean {
  return typeof fileName === 'string' && DEDUPE_LOGICAL_NAME.test(fileName.replace(/\\/g, '/'));
}

export function isDedupeObjectKey(objectKey: string | null | undefined): boolean {
  return typeof objectKey === 'string' && DEDUPE_OBJECT_NAME.test(objectKey.replace(/\\/g, '/'));
}

export function isSharedDedupeBlob(fileName: string | null | undefined): boolean {
  if (!fileName) {
    return false;
  }
  const normalized = fileName.replace(/\\/g, '/');
  return isDedupeLogicalName(normalized) || isDedupeObjectKey(normalized);
}

export function hashFromBlobRef(fileName: string | null | undefined): string | null {
  if (!fileName) {
    return null;
  }
  const normalized = fileName.replace(/\\/g, '/');
  const logical = normalized.match(DEDUPE_LOGICAL_NAME);
  if (logical) {
    return logical[2];
  }
  const objectKey = normalized.match(DEDUPE_OBJECT_NAME);
  return objectKey ? objectKey[2] : null;
}

export function toS3ObjectKey(fileName: string): string {
  const normalized = fileName.replace(/\\/g, '/');
  if (normalized.startsWith(`${S3_ROOT_PREFIX}/`)) {
    return normalized;
  }
  if (isDedupeLogicalName(normalized)) {
    return `${S3_ROOT_PREFIX}/${normalized}`;
  }
  return `${S3_ROOT_PREFIX}/${normalized}`;
}

export function shouldSkipAutomaticBlobDeletion(fileName: string | null | undefined): boolean {
  return isSharedDedupeBlob(fileName);
}

export async function toBuffer(file: Buffer | Transform | Readable): Promise<Buffer> {
  if (Buffer.isBuffer(file)) {
    return file;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of file) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export async function storeMediaObject(params: {
  dedupeEnabled: boolean;
  logicalFileName: string;
  buffer: Buffer;
  contentType: string;
  store: MediaObjectStore;
}): Promise<StoredMediaObject> {
  const { dedupeEnabled, logicalFileName, buffer, contentType, store } = params;

  if (!dedupeEnabled) {
    await store.put(toS3ObjectKey(logicalFileName), buffer, contentType);
    return {
      fileName: logicalFileName,
      contentHash: null,
      uploaded: true,
    };
  }

  const contentHash = sha256Hex(buffer);
  const fileName = blobLogicalName(contentHash);
  const objectKey = blobObjectKey(contentHash);

  if (await store.exists(objectKey)) {
    return {
      fileName,
      contentHash,
      uploaded: false,
    };
  }

  try {
    await store.put(objectKey, buffer, contentType);
    return {
      fileName,
      contentHash,
      uploaded: true,
    };
  } catch (error) {
    if (await store.exists(objectKey)) {
      return {
        fileName,
        contentHash,
        uploaded: false,
      };
    }
    throw error;
  }
}

export function collectReferencedBlobKeys(mediaRows: MediaReference[]): Set<string> {
  const referenced = new Set<string>();

  for (const row of mediaRows) {
    const hashFromName = hashFromBlobRef(row.fileName);
    if (hashFromName) {
      referenced.add(blobObjectKey(hashFromName));
    }
    if (isSha256Hex(row.contentHash?.toLowerCase())) {
      referenced.add(blobObjectKey(row.contentHash.toLowerCase()));
    }
  }

  return referenced;
}

export function findOrphanBlobKeys(objectKeys: string[], mediaRows: MediaReference[]): string[] {
  const referenced = collectReferencedBlobKeys(mediaRows);
  return objectKeys
    .map((key) => key.replace(/\\/g, '/'))
    .filter((key) => isDedupeObjectKey(key) && !referenced.has(key))
    .sort();
}

export function parseCleanupArgs(argv: string[]): { apply: boolean } {
  return {
    apply: argv.includes('--delete') || argv.includes('--apply'),
  };
}
