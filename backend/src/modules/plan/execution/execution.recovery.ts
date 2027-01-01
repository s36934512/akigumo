import { z } from "zod";

import { kernelConfig } from "#app/config/kernel.js";
import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import { logger } from "#app/infrastructure/logger/index.js";
import {
    getStagingSessionState,
    stagingProtection,
} from "#app/modules/staging/index.js";

import { releaseExecutionResources } from "./execution.resources.js";
import {
    IMPORT_OPERATION_PROGRESS_TYPE,
    progressSchema,
} from "./execution.schema.js";

// Kernel transport exhaustion may never deliver an event
// to XState. Check only the current attempt and its latest
// step, never an old failed delivery.
export async function reconcileInterruptedAttempt(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    executionId: string,
) {
    const activeExecution = await tx.importExecution.findFirst({
        where: {
            sessionId,
            id: executionId,
            status: {
                in: ["PENDING", "RUNNING", "CANCEL_REQUESTED"],
            },
        },
        select: {
            id: true,
            workflowId: true,
            status: true,
        },
    });

    if (!activeExecution) {
        return;
    }

    // The workflow engine appends the next dispatch
    // under this row lock.
    // Read the latest step only after an in-flight
    // result has committed.
    await tx.$queryRaw`
        SELECT id FROM workflow_state
        WHERE id = ${activeExecution.workflowId}::uuid
        FOR UPDATE
    `;

    const lastStep = await tx.outbox.findFirst({
        where: {
            workflowId: activeExecution.workflowId,
        },
        orderBy: {
            id: "desc",
        },
        select: {
            status: true,
            operation: true,
            updatedAt: true,
        },
    });

    if (lastStep?.status === "PENDING" || lastStep?.status === "PROCESSING") {
        return;
    }

    const leaseTimeoutMs = kernelConfig.processingLeaseTimeoutMinutes * 60_000;

    let error: string;

    if (!lastStep) {
        error = "OUTBOX_MISSING";
    } else if (lastStep.status === "FAILED") {
        error = "OUTBOX_FAILED";
    } else if (
        lastStep.operation === "GRAPH_INTENT_CREATED" &&
        lastStep.status === "COMPLETED" &&
        Date.now() - lastStep.updatedAt.getTime() > leaseTimeoutMs
    ) {
        // No result Outbox arrived. Explicit retry reuses
        // the compiled graph operation ID.
        error = "GRAPH_RESULT_TIMEOUT";
    } else {
        const workflow = await tx.workflowState.findUnique({
            where: {
                id: activeExecution.workflowId,
            },
            select: {
                lastError: true,
            },
        });

        if (
            workflow &&
            !workflow.lastError &&
            Date.now() - lastStep.updatedAt.getTime() <= leaseTimeoutMs
        ) {
            return;
        }

        error = workflow ? "WORKFLOW_FAILED" : "WORKFLOW_MISSING";
    }

    const finishedAt = new Date();

    // Missing acknowledgement does not imply that
    // Neo4j rolled back.
    // Keep the execution retryable until its receipt
    // can be reconciled.
    const cancelled =
        activeExecution.status === "CANCEL_REQUESTED" &&
        error !== "GRAPH_RESULT_TIMEOUT";

    const changed = await tx.importExecution.updateMany({
        where: activeExecution,
        data: {
            status: cancelled ? "CANCELLED" : "FAILED",
            finishedAt,
        },
    });

    if (!changed.count) {
        return;
    }

    if (cancelled) {
        await releaseExecutionResources(tx, activeExecution.id, sessionId);
    }

    const runningOperation = await tx.workflowState.findFirst({
        where: {
            correlationId: activeExecution.id,
            workflowType: IMPORT_OPERATION_PROGRESS_TYPE,
            status: "RUNNING",
        },
    });

    if (runningOperation) {
        await tx.workflowState.update({
            where: {
                id: runningOperation.id,
            },
            data: {
                status: "FAILED",
                data: {
                    ...progressSchema.parse(runningOperation.data),
                    error,
                    processingId: null,
                    finishedAt: finishedAt.toISOString(),
                },
            },
        });
    }
}

export async function recoverImportExecutions() {
    const ownerList = await stagingProtection.listOwners("EXECUTION");

    for (const owner of ownerList) {
        try {
            await prisma.$transaction(async (tx) => {
                await stagingProtection.lockOwner(tx, owner);

                const { sessionId, ownerId } = owner;

                if (!z.uuid().safeParse(ownerId).success) {
                    await stagingProtection.releaseOwner(tx, owner);

                    return;
                }

                await reconcileInterruptedAttempt(tx, sessionId, ownerId);

                const execution = await tx.importExecution.findUnique({
                    where: {
                        id: ownerId,
                    },
                    select: {
                        status: true,
                        sessionId: true,
                    },
                });

                if (execution && execution.sessionId !== sessionId) {
                    await stagingProtection.releaseOwner(tx, owner);

                    return;
                }

                if (execution?.status === "FAILED") {
                    const session = await getStagingSessionState(tx, sessionId);

                    if (
                        session?.status === "OPEN" &&
                        session.expiresAt > new Date()
                    ) {
                        return;
                    }
                } else if (
                    execution &&
                    execution.status !== "CANCELLED" &&
                    execution.status !== "SUCCEEDED"
                ) {
                    return;
                }

                await releaseExecutionResources(tx, ownerId, sessionId);
            });
        } catch (error) {
            logger.warn(
                {
                    err: error,
                    owner,
                },
                "匯入執行保護復原失敗",
            );
        }
    }
}
