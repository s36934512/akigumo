import { prisma } from "#app/infrastructure/database/prisma.js";
import { enqueue } from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js";

import type { CreateArchiveInput } from "./archive-create.schema.js";

export async function createArchive({ type, name }: CreateArchiveInput) {
    return prisma.$transaction(async (tx) => {
        const archive = await tx.archive.create({
            data: {
                type,
                name,
            },
            select: {
                id: true,
            },
        });

        await enqueue(tx, {
            entityType: "ARCHIVE",
            entityId: archive.id,
            operation: "UPSERT",
        });

        return archive;
    });
}
