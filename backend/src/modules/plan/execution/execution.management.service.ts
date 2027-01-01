import { HTTPException } from "hono/http-exception";

import { prisma } from "#app/infrastructure/database/prisma.js";
import type { ImportExecution } from "#generated/prisma/client.js";

import { CompiledImportPlanSchema } from "../plan.compiled.schema.js";
import {
    IMPORT_OPERATION_PROGRESS_TYPE,
    type OperationProgress,
    type OperationStatus,
    operationStatusSchema,
    progressSchema,
} from "./execution.schema.js";
import {
    cancelImportExecution,
    createImportExecution,
    retryImportExecution,
} from "./execution.service.js";

function mapExecutionToResponse(execution: ImportExecution) {
    return {
        id: execution.id,
        planId: execution.planId,
        workflowId: execution.workflowId,
        status: execution.status,
        createdAt: execution.createdAt.toISOString(),
        startedAt: execution.startedAt?.toISOString() ?? null,
        finishedAt: execution.finishedAt?.toISOString() ?? null,
    };
}

function createInitialOperationProgress(): OperationProgress {
    return {
        attemptCount: 0,
        startedAt: null,
        finishedAt: null,
        processingId: null,
        result: null,
        error: null,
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
        throw new HTTPException(404, {
            message: "找不到 ImportExecution",
        });
    }

    return execution;
}

async function executeManagementAction(action: () => Promise<ImportExecution>) {
    try {
        const execution = await action();

        return mapExecutionToResponse(execution);
    } catch (error) {
        if (error instanceof HTTPException) {
            throw error;
        }

        if (error instanceof Error) {
            throw new HTTPException(409, {
                message: error.message,
                cause: error,
            });
        }

        throw error;
    }
}

export async function createSessionExecution(
    sessionId: string,
    planId: string,
) {
    return executeManagementAction(() =>
        createImportExecution(sessionId, planId),
    );
}

export async function getExecution(sessionId: string, executionId: string) {
    const execution = await requireExecution(sessionId, executionId);

    return mapExecutionToResponse(execution);
}

export async function getExecutionProgress(
    sessionId: string,
    executionId: string,
) {
    const execution = await requireExecution(sessionId, executionId);

    const compiledPlan = CompiledImportPlanSchema.parse(execution.compiledPlan);

    const progressRowList = await prisma.workflowState.findMany({
        where: {
            correlationId: execution.id,
            workflowType: IMPORT_OPERATION_PROGRESS_TYPE,
        },
        select: {
            id: true,
            status: true,
            data: true,
        },
    });

    const progressRowMap = new Map(progressRowList.map((row) => [row.id, row]));

    const operationList = compiledPlan.operationList.map((operation) => {
        const progressRow = progressRowMap.get(operation.operationId);

        const progress = progressRow
            ? progressSchema.parse(progressRow.data)
            : createInitialOperationProgress();

        return {
            operationId: operation.operationId,
            type: operation.type,
            status: operationStatusSchema.parse(
                progressRow?.status ?? "PENDING",
            ),
            attemptCount: progress.attemptCount,
            startedAt: progress.startedAt,
            finishedAt: progress.finishedAt,
            result: progress.result,
            error: progress.error,
        };
    });

    const countOperationByStatus = (status: OperationStatus) =>
        operationList.filter((operation) => operation.status === status).length;

    return {
        execution: mapExecutionToResponse(execution),
        operationCount: operationList.length,
        completedCount: countOperationByStatus("SUCCEEDED"),
        failedCount: countOperationByStatus("FAILED"),
        pendingCount: countOperationByStatus("PENDING"),
        runningCount: countOperationByStatus("RUNNING"),
        operations: operationList,
    };
}

export async function retrySessionExecution(sessionId: string, planId: string) {
    return executeManagementAction(() =>
        retryImportExecution(sessionId, planId),
    );
}

export async function cancelSessionExecution(
    sessionId: string,
    planId: string,
) {
    return executeManagementAction(() =>
        cancelImportExecution(sessionId, planId),
    );
}
