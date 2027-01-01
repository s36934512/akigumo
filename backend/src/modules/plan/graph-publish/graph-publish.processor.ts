import { prisma } from "#app/infrastructure/database/prisma.js";
import { enqueueBatch } from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js";
import { defineProcessor } from "#app/kernel/index.js";

import {
    lockExecutionStaging,
    releaseExecutionResources,
} from "../execution/execution.resources.js";
import {
    finishSchema,
    IMPORT_GRAPH_FINISH,
    IMPORT_OPERATION_PROGRESS_TYPE,
    progressSchema,
} from "../execution/execution.schema.js";
import { CompiledImportPlanSchema } from "../plan.compiled.schema.js";

export const finishGraphProcessor = defineProcessor(
    IMPORT_GRAPH_FINISH,
    finishSchema,
    async (task) => {
        const { executionId, operationId, outcome } = task.payload;
        const { workflowId } = task.context;

        return prisma.$transaction(async (tx) => {
            await lockExecutionStaging(tx, executionId);

            await tx.$queryRaw`
                SELECT id FROM import_execution 
                WHERE id = ${executionId}::uuid 
                FOR UPDATE
            `;

            const execution = await tx.importExecution.findUnique({
                where: {
                    id: executionId,
                    workflowId,
                },
            });

            if (!execution) {
                return { status: "FAILED", error: "SUPERSEDED_ATTEMPT" };
            }

            const cancelled = execution.status === "CANCEL_REQUESTED";
            const { operationList, sessionId } = CompiledImportPlanSchema.parse(
                execution.compiledPlan,
            );
            const index = operationList.findIndex(
                (item) => item.operationId === operationId,
            );

            if (operationList[index]?.type !== "GRAPH_PUBLISH") {
                throw new Error("INVALID_GRAPH_OPERATION");
            }

            const next =
                index + 1 < operationList.length
                    ? { executionId, index: index + 1 }
                    : null;
            const success = next
                ? { status: "CONTINUE", next }
                : { status: "SUCCEEDED" };
            const where = {
                id: operationId,
                correlationId: executionId,
                workflowType: IMPORT_OPERATION_PROGRESS_TYPE,
            };
            const row = await tx.workflowState.findUniqueOrThrow({ where });
            const progress = progressSchema.parse(row.data);

            if (row.status === "SUCCEEDED") {
                return success;
            }

            if (
                !["RUNNING", "CANCEL_REQUESTED"].includes(execution.status) ||
                row.status !== "RUNNING"
            ) {
                return {
                    status: "FAILED",
                    error: progress.error ?? "STALE_OPERATION",
                };
            }

            const result =
                outcome.status === "SUCCEEDED" ? outcome.result : null;
            const error = outcome.status === "FAILED" ? outcome.error : null;
            const finishedAt = new Date();

            await tx.workflowState.update({
                where,
                data: {
                    status: outcome.status,
                    data: {
                        ...progress,
                        processingId: null,
                        result,
                        error,
                        finishedAt: finishedAt.toISOString(),
                    },
                },
            });

            if (result) {
                await enqueueBatch(
                    tx,
                    result.archiveIdList.map((entityId) => ({
                        entityId,
                        entityType: "ARCHIVE",
                        operation: "UPSERT",
                    })),
                );
            }

            if (cancelled && (!result || next)) {
                await tx.importExecution.update({
                    where: {
                        id: executionId,
                        workflowId,
                    },
                    data: {
                        status: "CANCELLED",
                        finishedAt,
                    },
                });

                await releaseExecutionResources(tx, executionId, sessionId);

                return { status: "CANCELLED" };
            }

            if (result && next) {
                return success;
            }

            await tx.importExecution.update({
                where: {
                    id: executionId,
                    workflowId,
                },
                data: {
                    status: outcome.status,
                    finishedAt,
                },
            });

            if (outcome.status === "SUCCEEDED") {
                await releaseExecutionResources(tx, executionId, sessionId);
            }

            return outcome.status === "FAILED" ? outcome : success;
        });
    },
);
