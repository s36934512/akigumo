import { prisma } from "#app/infrastructure/database/prisma.js";
import { enqueue } from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js";

import { NonRetryableError } from "#app/kernel/index.js";
import type { ArchiveParent } from "../schema/index.js";
import type { CreateArchiveInput } from "./archive-create.schema.js";

export async function createArchive({
    id,
    type,
    name,
    parentList = [],
}: CreateArchiveInput & { id?: string; parentList?: ArchiveParent[] }) {
    return prisma.$transaction(async (tx) => {
        const parentIdList = parentList.flatMap((parent) =>
            parent.type === "ARCHIVE" ? [parent.archiveId] : [],
        );
        if (parentIdList.length) {
            const parentCount = await tx.archive.count({
                where: {
                    id: { in: parentIdList },
                    type:
                        type === "WORK"
                            ? { in: ["COLLECTION", "SERIES"] }
                            : "COLLECTION",
                },
            });
            if (parentCount !== parentIdList.length)
                throw new NonRetryableError("Invalid Archive parent");
        }
        const [archive] = await tx.archive.createManyAndReturn({
            data: [{ id, type, name }],
            skipDuplicates: true,
            select: { id: true },
        });
        if (!archive) {
            if (!id) throw new Error("Archive creation returned no ID");
            return { id };
        }

        await enqueue(tx, {
            entityType: "ARCHIVE",
            entityId: archive.id,
            operation: "UPSERT",
        });

        return archive;
    });
}
