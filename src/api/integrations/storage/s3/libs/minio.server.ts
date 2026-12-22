import { ConfigService, S3 } from '@config/env.config';
import { Logger } from '@config/logger.config';
import { BadRequestException } from '@exceptions';
import * as MinIo from 'minio';
import { join } from 'path';
import { Readable, Transform } from 'stream';

import {
  DEDUPE_OBJECT_PREFIX,
  isDedupeLogicalName,
  shouldSkipAutomaticBlobDeletion,
  storeMediaObject,
  toBuffer,
  toS3ObjectKey,
} from './s3-dedupe';

const logger = new Logger('S3 Service');

const BUCKET = new ConfigService().get<S3>('S3');

interface Metadata extends MinIo.ItemBucketMetadata {
  'Content-Type': string;
}

export type StoredMediaFile = {
  fileName: string;
  contentHash: string | null;
};

const minioClient = (() => {
  if (BUCKET?.ENABLE) {
    return new MinIo.Client({
      endPoint: BUCKET.ENDPOINT,
      port: BUCKET.PORT,
      useSSL: BUCKET.USE_SSL,
      accessKey: BUCKET.ACCESS_KEY,
      secretKey: BUCKET.SECRET_KEY,
      region: BUCKET.REGION,
    });
  }
})();

const bucketName = BUCKET.BUCKET_NAME;

const isDedupeEnabled = () => BUCKET?.DEDUPE === true;

const resolveObjectName = (fileName: string) => {
  if (isDedupeLogicalName(fileName) || fileName.replace(/\\/g, '/').startsWith('evolution-api/')) {
    return toS3ObjectKey(fileName);
  }
  return join('evolution-api', fileName);
};

const bucketExists = async () => {
  if (minioClient) {
    try {
      const list = await minioClient.listBuckets();
      return list.find((bucket) => bucket.name === bucketName);
    } catch {
      return false;
    }
  }
};

const setBucketPolicy = async () => {
  if (minioClient) {
    const policy = {
      Version: '2012-10-17',
      Statement: [
        {
          Effect: 'Allow',
          Principal: '*',
          Action: ['s3:GetObject'],
          Resource: [`arn:aws:s3:::${bucketName}/*`],
        },
      ],
    };
    await minioClient.setBucketPolicy(bucketName, JSON.stringify(policy));
  }
};

const createBucket = async () => {
  if (minioClient) {
    try {
      const exists = await bucketExists();
      if (!exists) {
        await minioClient.makeBucket(bucketName);
      }
      if (!BUCKET.SKIP_POLICY) {
        await setBucketPolicy();
      }
      logger.info(`S3 Bucket ${bucketName} - ON`);
      return true;
    } catch (error) {
      logger.error('S3 ERROR:');
      logger.error(error);
      return false;
    }
  }
};

createBucket();

const objectExists = async (objectName: string): Promise<boolean> => {
  if (!minioClient) {
    return false;
  }

  try {
    await minioClient.statObject(bucketName, objectName);
    return true;
  } catch (error) {
    const code = error?.code || error?.name;
    if (code === 'NotFound' || code === 'NoSuchKey' || code === 'NotFoundError') {
      return false;
    }
    throw error;
  }
};

const uploadFile = async (fileName: string, file: Buffer | Transform | Readable, size: number, metadata: Metadata) => {
  if (minioClient) {
    const objectName = join('evolution-api', fileName);
    try {
      metadata['custom-header-application'] = 'evolution-api';
      return await minioClient.putObject(bucketName, objectName, file, size, metadata);
    } catch (error) {
      logger.error(error);
      return error;
    }
  }
};

const uploadMediaFile = async (
  fileName: string,
  file: Buffer | Transform | Readable,
  size: number,
  metadata: Metadata,
): Promise<StoredMediaFile> => {
  if (!isDedupeEnabled()) {
    await uploadFile(fileName, file, size, metadata);
    return { fileName, contentHash: null };
  }

  if (!minioClient) {
    return { fileName, contentHash: null };
  }

  const buffer = await toBuffer(file);
  const stored = await storeMediaObject({
    dedupeEnabled: true,
    logicalFileName: fileName,
    buffer,
    contentType: metadata['Content-Type'],
    store: {
      exists: (objectKey) => objectExists(objectKey),
      put: async (objectKey, body, contentType) => {
        await minioClient.putObject(bucketName, objectKey, body, body.length, {
          'Content-Type': contentType,
          'custom-header-application': 'evolution-api',
        });
      },
    },
  });

  return {
    fileName: stored.fileName,
    contentHash: stored.contentHash,
  };
};

const getObjectUrl = async (fileName: string, expiry?: number) => {
  if (minioClient) {
    try {
      const objectName = resolveObjectName(fileName);
      if (expiry) {
        return await minioClient.presignedGetObject(bucketName, objectName, expiry);
      }
      return await minioClient.presignedGetObject(bucketName, objectName);
    } catch (error) {
      throw new BadRequestException(error?.message);
    }
  }
};

const uploadTempFile = async (
  folder: string,
  fileName: string,
  file: Buffer | Transform | Readable,
  size: number,
  metadata: Metadata,
) => {
  if (minioClient) {
    const objectName = join(folder, fileName);
    try {
      metadata['custom-header-application'] = 'evolution-api';
      return await minioClient.putObject(bucketName, objectName, file, size, metadata);
    } catch (error) {
      logger.error(error);
      return error;
    }
  }
};

const deleteFile = async (folder: string, fileName: string) => {
  if (minioClient) {
    const objectName = join(folder, fileName);
    if (shouldSkipAutomaticBlobDeletion(objectName) || shouldSkipAutomaticBlobDeletion(fileName)) {
      logger.warn(`Skipping automatic deletion of shared S3 blob ${objectName}`);
      return;
    }
    try {
      return await minioClient.removeObject(bucketName, objectName);
    } catch (error) {
      logger.error(error);
      return error;
    }
  }
};

const listDedupeBlobKeys = async (): Promise<string[]> => {
  if (!minioClient) {
    throw new BadRequestException('S3 storage not configured');
  }

  const objects: string[] = [];
  const stream = minioClient.listObjectsV2(bucketName, DEDUPE_OBJECT_PREFIX, true);

  return new Promise((resolve, reject) => {
    stream.on('data', (obj) => {
      if (obj?.name) {
        objects.push(obj.name);
      }
    });
    stream.on('end', () => resolve(objects));
    stream.on('error', reject);
  });
};

const removeObject = async (objectName: string) => {
  if (!minioClient) {
    throw new BadRequestException('S3 storage not configured');
  }
  await minioClient.removeObject(bucketName, objectName);
};

export {
  BUCKET,
  deleteFile,
  getObjectUrl,
  listDedupeBlobKeys,
  objectExists,
  removeObject,
  uploadFile,
  uploadMediaFile,
  uploadTempFile,
};
