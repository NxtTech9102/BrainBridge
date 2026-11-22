import { PrismaClient } from '@prisma/client';

/**
 * Execute database queries in an isolated transaction with tenant-scoped RLS.
 * Uses `SET LOCAL app.institution_id` so Neon connection poolers (PgBouncer)
 * do not leak tenant variables across requests.
 */
export async function withTenantContext<T>(
  prisma: PrismaClient,
  institutionId: string,
  callback: (tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0]) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    // Validate UUID format to prevent injection in raw SQL setting
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(institutionId)) {
      throw new Error(`Invalid institutionId format: ${institutionId}`);
    }

    await tx.$executeRawUnsafe(`SET LOCAL app.institution_id = '${institutionId}'`);
    return callback(tx);
  });
}
