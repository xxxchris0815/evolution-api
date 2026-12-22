import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
  blobLogicalName,
  blobObjectKey,
  findOrphanBlobKeys,
  parseCleanupArgs,
  sha256Hex,
  shouldSkipAutomaticBlobDeletion,
  storeMediaObject,
  toS3ObjectKey,
} from '../../src/api/integrations/storage/s3/libs/s3-dedupe';

const read = (relativePath: string) => readFileSync(join(process.cwd(), relativePath), 'utf8');

class MemoryStore {
  public readonly objects = new Map<string, { buffer: Buffer; contentType: string }>();
  public putCount = 0;

  public async exists(objectKey: string) {
    return this.objects.has(objectKey);
  }

  public async put(objectKey: string, buffer: Buffer, contentType: string) {
    this.putCount += 1;
    this.objects.set(objectKey, { buffer, contentType });
  }
}

describe('S3 SHA-256 media deduplication', () => {
  it('hashes buffers and builds deterministic cross-instance blob keys', () => {
    const buffer = Buffer.from('same-media-bytes');
    const hash = sha256Hex(buffer);

    assert.equal(hash.length, 64);
    assert.equal(hash, sha256Hex(Buffer.from('same-media-bytes')));
    assert.equal(blobLogicalName(hash), `blobs/sha256/${hash.slice(0, 2)}/${hash}`);
    assert.equal(blobObjectKey(hash), `evolution-api/blobs/sha256/${hash.slice(0, 2)}/${hash}`);
    assert.equal(toS3ObjectKey(blobLogicalName(hash)), blobObjectKey(hash));
  });

  it('keeps the legacy per-message key when S3_DEDUPE is false', async () => {
    const store = new MemoryStore();
    const logicalFileName = 'instance-a/5511999999999@s.whatsapp.net/image/photo.jpg';
    const buffer = Buffer.from('legacy-bytes');

    const stored = await storeMediaObject({
      dedupeEnabled: false,
      logicalFileName,
      buffer,
      contentType: 'image/jpeg',
      store,
    });

    assert.equal(stored.fileName, logicalFileName);
    assert.equal(stored.contentHash, null);
    assert.equal(stored.uploaded, true);
    assert.equal(store.putCount, 1);
    assert.equal(store.objects.has(toS3ObjectKey(logicalFileName)), true);
    assert.equal(store.objects.has(blobObjectKey(sha256Hex(buffer))), false);
  });

  it('uploads once on cache miss and skips PutObject on a cross-instance cache hit', async () => {
    const store = new MemoryStore();
    const buffer = Buffer.from('shared-sticker');
    const hash = sha256Hex(buffer);

    const first = await storeMediaObject({
      dedupeEnabled: true,
      logicalFileName: 'instance-a/chat/sticker/a.webp',
      buffer,
      contentType: 'image/webp',
      store,
    });
    const second = await storeMediaObject({
      dedupeEnabled: true,
      logicalFileName: 'instance-b/chat/sticker/b.webp',
      buffer,
      contentType: 'image/webp',
      store,
    });

    assert.equal(first.fileName, blobLogicalName(hash));
    assert.equal(first.contentHash, hash);
    assert.equal(first.uploaded, true);
    assert.equal(second.fileName, first.fileName);
    assert.equal(second.contentHash, hash);
    assert.equal(second.uploaded, false);
    assert.equal(store.putCount, 1);
    assert.equal(store.objects.get(blobObjectKey(hash))?.contentType, 'image/webp');
  });

  it('treats concurrent uploads of the same hash as idempotent', async () => {
    const store = new MemoryStore();
    const buffer = Buffer.from('race-bytes');
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const racingStore = {
      exists: (objectKey: string) => store.exists(objectKey),
      put: async (objectKey: string, body: Buffer, contentType: string) => {
        await gate;
        if (await store.exists(objectKey)) {
          throw new Error('already exists');
        }
        await store.put(objectKey, body, contentType);
      },
    };

    const firstPromise = storeMediaObject({
      dedupeEnabled: true,
      logicalFileName: 'instance-a/image/one.jpg',
      buffer,
      contentType: 'image/jpeg',
      store: racingStore,
    });
    const secondPromise = storeMediaObject({
      dedupeEnabled: true,
      logicalFileName: 'instance-b/image/two.jpg',
      buffer,
      contentType: 'image/jpeg',
      store: racingStore,
    });

    release();
    const [first, second] = await Promise.all([firstPromise, secondPromise]);

    assert.equal(first.fileName, second.fileName);
    assert.equal(store.objects.size, 1);
  });

  it('resolves presigned object keys for both legacy and deduped Media rows', () => {
    const legacy = 'instance-a/5511999999999@s.whatsapp.net/image/1710000000_photo.jpg';
    const hash = sha256Hex(Buffer.from('deduped'));
    const deduped = blobLogicalName(hash);

    assert.equal(toS3ObjectKey(legacy), `evolution-api/${legacy}`);
    assert.equal(toS3ObjectKey(deduped), blobObjectKey(hash));

    const minio = read('src/api/integrations/storage/s3/libs/minio.server.ts');
    assert.match(minio, /resolveObjectName\(fileName\)/);
    assert.match(minio, /presignedGetObject\(bucketName, objectName/);
    assert.match(minio, /uploadMediaFile/);

    const s3Service = read('src/api/integrations/storage/s3/services/s3.service.ts');
    assert.match(s3Service, /getObjectUrl\(media\.fileName, data\.expiry\)/);
  });

  it('lists orphan blobs in dry-run and only deletes when apply is requested', () => {
    const keptHash = sha256Hex(Buffer.from('kept'));
    const orphanHash = sha256Hex(Buffer.from('orphan'));
    const keptKey = blobObjectKey(keptHash);
    const orphanKey = blobObjectKey(orphanHash);
    const listed = [keptKey, orphanKey, 'evolution-api/instance-a/legacy.jpg'];

    const orphans = findOrphanBlobKeys(listed, [
      { fileName: blobLogicalName(keptHash), contentHash: keptHash },
      { fileName: 'instance-a/legacy.jpg', contentHash: null },
    ]);

    assert.deepEqual(orphans, [orphanKey]);
    assert.deepEqual(parseCleanupArgs([]), { apply: false });
    assert.deepEqual(parseCleanupArgs(['--dry-run']), { apply: false });
    assert.deepEqual(parseCleanupArgs(['--delete']), { apply: true });
    assert.deepEqual(parseCleanupArgs(['--apply']), { apply: true });
    assert.equal(shouldSkipAutomaticBlobDeletion(blobLogicalName(keptHash)), true);
    assert.equal(shouldSkipAutomaticBlobDeletion('instance-a/legacy.jpg'), false);

    const cleanup = read('src/utils/s3-cleanup-orphans.ts');
    assert.match(cleanup, /Dry-run only/);
    assert.match(cleanup, /--delete or --apply/);
    assert.match(read('package.json'), /"s3:cleanup-orphans"/);
  });

  it('adds a nullable Media.contentHash column with additive migrations', () => {
    const postgres = read('prisma/postgresql-migrations/20261222140000_add_media_content_hash/migration.sql');
    const mysql = read('prisma/mysql-migrations/20261222140000_add_media_content_hash/migration.sql');
    const bouncer = read('prisma/psql_bouncer-migrations/20261222140000_add_media_content_hash/migration.sql');
    const schema = read('prisma/postgresql-schema.prisma');
    const mysqlSchema = read('prisma/mysql-schema.prisma');
    const envExample = read('.env.example');

    assert.match(postgres, /ALTER TABLE "Media" ADD COLUMN "contentHash" VARCHAR\(64\)/);
    assert.match(postgres, /Media_contentHash_idx/);
    assert.doesNotMatch(postgres, /DROP TABLE|DROP COLUMN|DELETE FROM|UPDATE /i);

    assert.match(mysql, /ADD COLUMN `contentHash` VARCHAR\(64\) NULL/);
    assert.match(bouncer, /ADD COLUMN "contentHash" VARCHAR\(64\)/);
    assert.match(schema, /contentHash String\?\s+@db\.VarChar\(64\)/);
    assert.match(schema, /@@index\(\[contentHash\]\)/);
    assert.match(mysqlSchema, /contentHash String\?\s+@db\.VarChar\(64\)/);
    assert.match(envExample, /S3_DEDUPE=false/);
    assert.match(read('src/config/env.config.ts'), /DEDUPE: process\.env\?\.S3_DEDUPE === 'true'/);
  });

  it('wires media uploads through uploadMediaFile while SQS keeps legacy uploadFile', () => {
    const baileys = read('src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts');
    const meta = read('src/api/integrations/channel/meta/whatsapp.business.service.ts');
    const evolution = read('src/api/integrations/channel/evolution/evolution.channel.service.ts');
    const sqs = read('src/api/integrations/event/sqs/sqs.controller.ts');

    assert.match(baileys, /uploadMediaFile/);
    assert.match(baileys, /contentHash: stored\.contentHash/);
    assert.match(meta, /uploadMediaFile/);
    assert.match(evolution, /uploadMediaFile/);
    assert.match(sqs, /s3Service\.uploadFile/);
    assert.doesNotMatch(sqs, /uploadMediaFile/);
  });
});
