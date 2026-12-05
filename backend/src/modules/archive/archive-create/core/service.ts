import { prisma } from "#app/infrastructure/database/prisma.js";
import { enqueue } from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js";

import { getInitialArchiveStatus } from "./status.js";

type CreateArchiveInput = {
    type: "WORK" | "SERIES" | "COLLECTION";
    name: string;
};

export async function createArchive({ type, name }: CreateArchiveInput) {
    return prisma.$transaction(async (tx) => {
        const archive = await tx.archive.create({
            data: {
                type,
                name,
                status: getInitialArchiveStatus(type),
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
