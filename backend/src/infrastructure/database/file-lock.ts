import type { PrismaTypes } from "./prisma.js";

// New targets have no row yet. Acquire all advisory locks before any row
// lock, including when a batch shares only some IDs with another writer.
export async function lockFileWrites(
    tx: PrismaTypes.TransactionClient,
    targetIdList: string[],
    sourceIdList: string[] = [],
) {
    await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(hashtextextended(id::text, 0))
        FROM (SELECT DISTINCT unnest(${targetIdList}::uuid[]) AS id) AS target
        ORDER BY id
    `;

    const fileIdList = [...targetIdList, ...sourceIdList];
    await tx.$queryRaw`
        SELECT id FROM "file"
        WHERE id = ANY(${fileIdList}::uuid[])
        ORDER BY id FOR UPDATE
    `;
}
