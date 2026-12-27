import { Prisma } from "#app/generated/prisma/client.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { enqueueBatch } from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js";

import type { OntologyEditor } from "./edit/edit.schema.js";

export async function updateConceptList(input: OntologyEditor[]) {
    return prisma.$transaction(async (tx) => {
        const updated = await Promise.all(
            input.map((concept) =>
                tx.concept.update({
                    where: { id: concept.id },
                    data: {
                        name: concept.name,
                        description: concept.description,
                        metadata:
                            concept.metadata === null
                                ? Prisma.JsonNull
                                : concept.metadata,
                    },
                }),
            ),
        );

        await enqueueBatch(
            tx,
            updated.map((record) => ({
                entityType: "CONCEPT",
                entityId: record.id,
                operation: "UPSERT",
            })),
        );

        return updated.map((record) => record.id);
    });
}
