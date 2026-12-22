import { PrismaClient } from '@prisma/client';

import { listDedupeBlobKeys, removeObject } from '../api/integrations/storage/s3/libs/minio.server';
import { findOrphanBlobKeys, parseCleanupArgs } from '../api/integrations/storage/s3/libs/s3-dedupe';

async function main() {
  const { apply } = parseCleanupArgs(process.argv.slice(2));
  const prisma = new PrismaClient();

  try {
    const [objectKeys, mediaRows] = await Promise.all([
      listDedupeBlobKeys(),
      prisma.media.findMany({
        select: {
          fileName: true,
          contentHash: true,
        },
      }),
    ]);

    const orphans = findOrphanBlobKeys(objectKeys, mediaRows);

    console.log(`Found ${objectKeys.length} object(s) under evolution-api/blobs/sha256/`);
    console.log(`Referenced media rows: ${mediaRows.length}`);
    console.log(`Unreferenced blobs: ${orphans.length}`);

    for (const key of orphans) {
      console.log(`${apply ? 'DELETE' : 'DRY-RUN'} ${key}`);
    }

    if (!apply) {
      console.log('Dry-run only. Re-run with --delete or --apply to remove unreferenced blobs.');
      return;
    }

    for (const key of orphans) {
      await removeObject(key);
    }

    console.log(`Deleted ${orphans.length} unreferenced blob(s).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
