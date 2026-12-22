const WEBHOOK_ONLY_FIELDS = ['scheduled', 'pollUpdates', 'eventResponses'] as const;

/**
 * Prisma `Message` has no webhook-only fields such as `scheduled`.
 * Keep those fields on the HTTP response and webhook payload, and persist only schema columns.
 */
export function toPrismaMessageData(messageRaw: Record<string, any>): any {
  const prismaMessageData = { ...messageRaw };

  for (const field of WEBHOOK_ONLY_FIELDS) {
    delete prismaMessageData[field];
  }

  return prismaMessageData;
}
