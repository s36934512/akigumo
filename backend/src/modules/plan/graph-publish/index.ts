import { prisma } from "#app/infrastructure/database/prisma.js";
import { buildGraphOperation } from "#app/modules/graph/graph-sync/graph-sync.operation.js";
import { defineGraphSyncTask } from "#app/modules/graph/graph-sync/graph-sync.task.js";

import {
    lockExecutionStaging,
    requireExecutionResources,
    requireSavedFiles,
} from "../execution/execution.resources.js";
import { publicationKeySchema } from "../execution/execution.schema.js";
import { CompiledImportPlanSchema } from "../plan.compiled.schema.js";

async function loadGraphPublication(executionId: string, operationId: string) {
    return prisma.$transaction(async (tx) => {
        await lockExecutionStaging(tx, executionId);

        const execution = await tx.importExecution.findUniqueOrThrow({
            where: {
                id: executionId,
                status: { in: ["RUNNING", "CANCEL_REQUESTED"] },
            },
            select: {
                sessionId: true,
                compiledPlan: true,
            },
        });

        const plan = CompiledImportPlanSchema.parse(execution.compiledPlan);
        const operation = plan.operationList.find(
            (item) => item.operationId === operationId,
        );

        if (
            plan.sessionId !== execution.sessionId ||
            operation?.type !== "GRAPH_PUBLISH"
        ) {
            throw new Error("INVALID_GRAPH_OPERATION");
        }

        await requireExecutionResources(tx, executionId, plan);
        await requireSavedFiles(tx, executionId, plan);

        const stateList = await tx.entityState.findMany({
            where: {
                id: {
                    in: operation.input.definitions.map((item) => item.stateId),
                },
            },
            select: { id: true, createdAt: true },
        });
        const timeMap = new Map(
            stateList.map((state) => [state.id, state.createdAt.toISOString()]),
        );
        const definitions = operation.input.definitions.map((item) => {
            const stateCreatedAt = timeMap.get(item.stateId);
            if (!stateCreatedAt) {
                throw new Error("ENTITY_STATE_CONFLICT");
            }
            return { ...item, stateCreatedAt };
        });
        return {
            operationId,
            target: plan.target,
            input: { ...operation.input, definitions },
            preconditions: operation.preconditions,
        };
    });
}

export const importPublicationTask = defineGraphSyncTask(
    "upload-publish",
    publicationKeySchema,
    async ({ executionId, operationId }) => {
        const publication = await loadGraphPublication(
            executionId,
            operationId,
        );

        return buildGraphOperation("UPLOAD_PUBLISH", publication);
    },
);
