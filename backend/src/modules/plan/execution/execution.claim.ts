import { prisma } from "#app/infrastructure/database/prisma.js";
import type { Task } from "#app/kernel/index.js";

import { CompiledImportPlanSchema } from "../plan.compiled.schema.js";
import { lockExecutionStep } from "./execution.lock.js";
import {
    releaseExecutionResources,
    requireExecutionResources,
} from "./execution.resources.js";
import {
    type ExecutionStep,
    IMPORT_OPERATION_PROGRESS_TYPE,
    progressSchema,
} from "./execution.schema.js";

export async function claimExecutionStep(task: Task<ExecutionStep>) {
    const { executionId, index } = task.payload;

    return prisma.$transaction(async (tx) => {
        await lockExecutionStep(tx, task);

        const execution = await tx.importExecution.findUniqueOrThrow({
            where: { id: executionId },
        });

        if (execution.workflowId !== task.context.workflowId) {
            return {
                status: "FAILED" as const,
                error: "SUPERSEDED_ATTEMPT",
            };
        }

        const compiledPlan = CompiledImportPlanSchema.parse(
            execution.compiledPlan,
        );

        const { sessionId, operationList } = compiledPlan;

        if (sessionId !== execution.sessionId) {
            throw new Error("IMPORT_SESSION_MISMATCH");
        }

        if (execution.status === "CANCELLED") {
            return {
                status: "CANCELLED" as const,
            };
        }

        const operation = operationList[index];

        if (!operation) {
            throw new Error("Invalid import step");
        }

        const where = {
            id: operation.operationId,
            correlationId: executionId,
            workflowType: IMPORT_OPERATION_PROGRESS_TYPE,
        };

        const row = await tx.workflowState.findUniqueOrThrow({
            where,
        });

        const progress = progressSchema.parse(row.data);

        if (row.status === "SUCCEEDED") {
            return {
                status: "COMPLETED" as const,
                operationCount: operationList.length,
            };
        }

        await requireExecutionResources(tx, executionId, compiledPlan);

        if (execution.status === "CANCEL_REQUESTED") {
            await tx.importExecution.update({
                where: { id: executionId },
                data: {
                    status: "CANCELLED",
                    finishedAt: new Date(),
                },
            });

            await releaseExecutionResources(tx, executionId, sessionId);

            return {
                status: "CANCELLED" as const,
            };
        }

        if (execution.status !== "PENDING" && execution.status !== "RUNNING") {
            return {
                status: "FAILED" as const,
                error: progress.error ?? execution.status,
            };
        }

        const processingId = task.metadata.processingId;

        if (
            row.status !== "RUNNING" ||
            progress.processingId !== processingId
        ) {
            const startedAt = new Date();

            await tx.importExecution.update({
                where: { id: executionId },
                data: {
                    status: "RUNNING",
                    startedAt: execution.startedAt ?? startedAt,
                },
            });

            await tx.workflowState.update({
                where,
                data: {
                    status: "RUNNING",
                    data: {
                        attemptCount: progress.attemptCount + 1,
                        processingId,
                        startedAt: startedAt.toISOString(),
                        finishedAt: null,
                        error: null,
                        result: null,
                    },
                },
            });
        }

        return {
            status: "CLAIMED" as const,
            operation,
            plan: compiledPlan,
            sessionId,
            where,
            operationCount: operationList.length,
        };
    });
}
