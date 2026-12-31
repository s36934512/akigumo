import { HTTPException } from "hono/http-exception";

import { prisma } from "#app/infrastructure/database/prisma.js";
import type { ImportExecution } from "#generated/prisma/client.js";

import { CompiledImportPlanSchema } from "../plan.compiled.schema.js";
import { operationResponse } from "./execution.management.schema.js";
import { operationProgressType, progressSchema } from "./execution.schema.js";
import {
    cancelImportExecution,
    createImportExecution,
    retryImportExecution,
} from "./execution.service.js";

function mapExecution(row: ImportExecution) {
    return {
        id: row.id,
        planId: row.planId,
        workflowId: row.workflowId,
        status: row.status,
        createdAt: row.createdAt.toISOString(),
        startedAt: row.startedAt?.toISOString() ?? null,
        finishedAt: row.finishedAt?.toISOString() ?? null,
    };
}

async function requireExecution(sessionId: string, executionId: string) {
    const execution = await prisma.importExecution.findFirst({
        where: {
            id: executionId,
            sessionId,
        },
    });

    if (!execution) {
        throw new HTTPException(404, { message: "找不到 ImportExecution" });
    }

    return execution;
}

export async function createSessionExecution(
    sessionId: string,
    planId: string,
) {
    try {
        return mapExecution(await createImportExecution(sessionId, planId));
    } catch (error) {
        if (error instanceof Error) {
            throw new HTTPException(409, { message: error.message });
        }

        throw error;
    }
}

export async function getExecution(sessionId: string, executionId: string) {
    return mapExecution(await requireExecution(sessionId, executionId));
}

export async function getExecutionProgress(
    sessionId: string,
    executionId: string,
) {
    const execution = await requireExecution(sessionId, executionId);

    const compiled = CompiledImportPlanSchema.parse(execution.compiledPlan);
    const rows = await prisma.workflowState.findMany({
        where: {
            correlationId: execution.id,
            workflowType: operationProgressType,
        },
    });
    const operationMap = new Map(rows.map((row) => [row.id, row]));
    const operations = compiled.operationList.map((operation) => {
        const row = operationMap.get(operation.operationId);
        const progress = row
            ? progressSchema.parse(row.data)
            : {
                  attemptCount: 0,
                  startedAt: null,
                  finishedAt: null,
                  processingId: null,
                  result: null,
                  error: null,
              };

        return {
            operationId: operation.operationId,
            type: operation.type,
            status: operationResponse.shape.status.parse(
                row?.status ?? "PENDING",
            ),
            attemptCount: progress.attemptCount,
            startedAt: progress.startedAt,
            finishedAt: progress.finishedAt,
            result: progress.result,
            error: progress.error,
        };
    });

    const count = (status: string) =>
        operations.filter((operation) => operation.status === status).length;

    return {
        execution: mapExecution(execution),
        operationCount: operations.length,
        completedCount: count("SUCCEEDED"),
        failedCount: count("FAILED"),
        pendingCount: count("PENDING"),
        runningCount: count("RUNNING"),
        operations,
    };
}

export async function retrySessionExecution(sessionId: string, planId: string) {
    try {
        return mapExecution(await retryImportExecution(sessionId, planId));
    } catch (error) {
        if (error instanceof Error) {
            throw new HTTPException(409, { message: error.message });
        }

        throw error;
    }
}

export async function cancelSessionExecution(
    sessionId: string,
    planId: string,
) {
    try {
        return mapExecution(await cancelImportExecution(sessionId, planId));
    } catch (error) {
        if (error instanceof Error) {
            throw new HTTPException(409, { message: error.message });
        }

        throw error;
    }
}
