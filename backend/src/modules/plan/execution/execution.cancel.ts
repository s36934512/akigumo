import { z } from "zod";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { lockStagingSession } from "#app/modules/staging/index.js";

import { ImportExecutionError } from "./execution.error.js";
import {
    lockExecutionStaging,
    releaseExecutionResources,
} from "./execution.resources.js";
import { IMPORT_OPERATION_PROGRESS_TYPE } from "./execution.schema.js";

export async function cancelImportExecution(sessionId: string, planId: string) {
    z.uuid().parse(sessionId);
    z.uuid().parse(planId);

    return prisma.$transaction(async (tx) => {
        await lockStagingSession(tx, sessionId);

        const targetExecution = await tx.importExecution.findFirst({
            where: {
                planId,
                sessionId,
            },
            select: {
                id: true,
            },
        });

        if (!targetExecution) {
            throw new ImportExecutionError("EXECUTION_NOT_FOUND");
        }

        await lockExecutionStaging(tx, targetExecution.id);

        await tx.$queryRaw`
            SELECT id FROM import_plan
            WHERE id = ${planId}::uuid
                AND session_id = ${sessionId}::uuid
            FOR UPDATE
        `;

        const execution = await tx.importExecution.findFirst({
            where: {
                planId,
                sessionId,
            },
        });

        if (!execution) {
            throw new ImportExecutionError("EXECUTION_NOT_FOUND");
        }

        if (execution.status === "CANCELLED") {
            return execution;
        }

        if (execution.status === "SUCCEEDED") {
            throw new ImportExecutionError("EXECUTION_SUCCEEDED");
        }

        if (execution.status === "FAILED") {
            const unresolvedOperation = await tx.workflowState.findFirst({
                where: {
                    correlationId: execution.id,
                    workflowType: IMPORT_OPERATION_PROGRESS_TYPE,
                    status: "FAILED",
                    data: {
                        path: ["error"],
                        equals: "GRAPH_RESULT_TIMEOUT",
                    },
                },
                select: {
                    id: true,
                },
            });

            if (unresolvedOperation) {
                throw new ImportExecutionError("GRAPH_RESULT_TIMEOUT");
            }
        }

        const finishedAt = new Date();

        const status =
            execution.status === "PENDING" || execution.status === "FAILED"
                ? "CANCELLED"
                : "CANCEL_REQUESTED";

        const changed = await tx.importExecution.updateMany({
            where: {
                id: execution.id,
                status: execution.status,
                workflowId: execution.workflowId,
            },
            data: {
                status,
                finishedAt: status === "CANCELLED" ? finishedAt : null,
            },
        });

        if (!changed.count) {
            throw new ImportExecutionError("EXECUTION_CHANGED");
        }

        if (status === "CANCELLED") {
            await tx.workflowState.updateMany({
                where: {
                    id: execution.workflowId,
                },
                data: {
                    status: "CANCELLED",
                    lastError: null,
                },
            });

            await releaseExecutionResources(tx, execution.id, sessionId);
        }

        return tx.importExecution.findUniqueOrThrow({
            where: {
                id: execution.id,
            },
        });
    });
}
