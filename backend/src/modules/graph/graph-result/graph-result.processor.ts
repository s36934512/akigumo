import { prisma } from "#app/infrastructure/database/prisma.js";
import { enqueueBatch } from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js";
import { z } from "zod";
import { GraphOperationResultPayloadSchema } from "#app/contracts/index.js";
import { AssociationChangeSchema } from "#app/infrastructure/sse/event.js";
import { sseEventPublisher } from "#app/infrastructure/sse/index.js";
import { defineProcessor, NonRetryableError } from "#app/kernel/index.js";

export const GRAPH_OPERATION_RESULT = "GRAPH_OPERATION_RESULT";

export const graphOperationResultProcessor = defineProcessor(
    GRAPH_OPERATION_RESULT,
    GraphOperationResultPayloadSchema,
    async (input) => {
        const result = input.payload;

        if (result.status === "FAILURE") {
            throw new NonRetryableError(result.error.message, result.error);
        }

        const archiveSet = new Set<string>();
        const conceptSet = new Set<string>();
        for (const record of result.execution.records) {
            const reference = z
                .object({
                    archiveId: z.uuid().nullish(),
                    endArchiveId: z.uuid().nullish(),
                    archiveIdList: z.uuid().array().optional(),
                    conceptId: z.uuid().nullish(),
                })
                .parse(record);
            for (const id of [
                reference.archiveId,
                reference.endArchiveId,
                ...(reference.archiveIdList ?? []),
            ])
                if (id) archiveSet.add(id);
            if (reference.conceptId) conceptSet.add(reference.conceptId);
        }
        await enqueueBatch(prisma, [
            ...Array.from(archiveSet, (entityId) => ({
                entityId,
                entityType: "ARCHIVE" as const,
                operation: "UPSERT" as const,
            })),
            ...Array.from(conceptSet, (entityId) => ({
                entityId,
                entityType: "CONCEPT" as const,
                operation: "UPSERT" as const,
            })),
        ]);

        const association = AssociationChangeSchema.safeParse(
            result.execution.records[0]?.association,
        );
        const equivalence = z
            .uuid()
            .array()
            .safeParse(result.execution.records[0]?.equivalence);
        await sseEventPublisher.publish({
            timestamp: Date.now(),
            type: "GRAPH_CHANGED",
            payload: association.success
                ? {
                      association: {
                          ...association.data,
                          workflowId: input.context.workflowId,
                      },
                  }
                : equivalence.success
                  ? { equivalence: equivalence.data }
                  : {},
        });

        return result;
    },
);
