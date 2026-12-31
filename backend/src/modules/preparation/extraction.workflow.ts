import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { assign, createMachine } from "xstate";
import { z } from "zod";

import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import { logger } from "#app/infrastructure/logger/index.js";
import { defineProcessor, type Task } from "#app/kernel/index.js";
import {
    cleanExtractionAttempt,
    createExtractionDirectory,
    type ExtractionWorkspace,
    getPreparationSource,
    lockStagingItems,
    publishDerivation,
    stagingProtection,
    touchStagingSession,
} from "#app/modules/staging/index.js";
import type { MachineContext } from "#app/workflow/index.js";

import { type PreparedTree, prepareZipTree } from "./preparation.extract.js";
import {
    type ExtractionInput,
    extractionInput,
    extractionOperation,
    extractionState,
    extractionWorkflowType,
} from "./preparation.schema.js";
import {
    buildAnalysisWorkflow,
    preparationOwner,
} from "./preparation.store.js";

type ExtractionTask = Task<ExtractionInput>;
type ExtractionContext = ExtractionInput & MachineContext;
type Transaction = PrismaTypes.TransactionClient;
const publicationOptions = { timeout: 60_000 };

const extractionResult = z.object({
    data: z.discriminatedUnion("status", [
        z.object({ status: z.literal("SUCCEEDED"), derivationId: z.uuid() }),
        z.object({ status: z.literal("CANCELLED") }),
        z.object({ status: z.literal("FAILED"), error: z.string() }),
    ]),
});
type ExtractionResult = z.infer<typeof extractionResult>["data"];

export const extractionMachine = createMachine({
    id: "preparationExtraction",
    initial: "RUNNING",
    context: ({ input }): ExtractionContext => ({
        ...extractionInput.parse(input),
        error: null,
        nextIntent: null,
    }),
    states: {
        RUNNING: {
            on: {
                [`${extractionOperation}_SUCCEEDED`]: [
                    {
                        guard: ({ event, context }) => {
                            const result = extractionResult.parse(event).data;
                            return (
                                result.status === "SUCCEEDED" &&
                                result.derivationId === context.derivationId
                            );
                        },
                        target: "SUCCEEDED",
                    },
                    {
                        guard: ({ event }) =>
                            extractionResult.parse(event).data.status ===
                            "CANCELLED",
                        target: "CANCELLED",
                    },
                    {
                        target: "FAILED",
                        actions: assign(({ event }) => {
                            const result = extractionResult.parse(event).data;
                            return {
                                error:
                                    result.status === "FAILED"
                                        ? result.error
                                        : "解壓縮批次不符",
                            };
                        }),
                    },
                ],
                [`${extractionOperation}_FAILED`]: {
                    target: "FAILED",
                    actions: assign({ error: "解壓縮任務執行失敗" }),
                },
            },
        },
        SUCCEEDED: { type: "final" },
        FAILED: { type: "final" },
        CANCELLED: { type: "final" },
    },
});

type ExtractionAccess =
    | {
          status: "ACTIVE";
          workspaceId: string | null;
          processingId: string | null;
          cancelling: boolean;
      }
    | ExtractionResult;

async function lockExtraction(
    tx: Transaction,
    task: ExtractionTask,
): Promise<ExtractionAccess> {
    const { sessionId, itemId, attemptId, derivationId } = task.payload;
    const { workflowId } = task.context;
    const { outboxId, processingId } = task.metadata;

    await lockStagingItems(tx, sessionId, [itemId]);

    const lease = await tx.outbox.updateMany({
        where: {
            id: outboxId,
            workflowId,
            processingId,
            operation: extractionOperation,
            status: "PROCESSING",
        },
        data: { processingStartedAt: new Date() },
    });

    if (!lease.count) {
        throw new Error("EXTRACTION_LEASE_LOST");
    }

    const row = await tx.workflowState.findUniqueOrThrow({
        where: {
            id: workflowId,
            correlationId: sessionId,
            workflowType: extractionWorkflowType,
        },
    });

    const state = extractionState.parse(row.data);

    if (state.attemptId !== attemptId) {
        return { status: "CANCELLED" };
    }

    if (
        state.sessionId !== sessionId ||
        state.itemId !== itemId ||
        state.derivationId !== derivationId
    ) {
        throw new Error("EXTRACTION_TARGET_MISMATCH");
    }

    if (row.status === "SUCCEEDED") {
        return { status: "SUCCEEDED", derivationId };
    }

    if (row.status === "CANCELLED") {
        return { status: "CANCELLED" };
    }

    if (row.status === "FAILED") {
        return { status: "FAILED", error: row.lastError ?? "解壓縮失敗" };
    }

    if (!["PENDING", "RUNNING", "CANCELLING"].includes(row.status)) {
        throw new Error("INVALID_EXTRACTION_STATE");
    }

    await stagingProtection.requireTargets(
        tx,
        preparationOwner(sessionId, workflowId),
        [itemId],
    );

    return {
        status: "ACTIVE",
        workspaceId: state.workspaceId,
        processingId: state.processingId,
        cancelling: row.status === "CANCELLING",
    };
}

async function claimExtraction(
    task: ExtractionTask,
    workspace: ExtractionWorkspace,
): Promise<ExtractionAccess | null> {
    const { sessionId, derivationId } = task.payload;

    return prisma.$transaction(async (tx) => {
        const access = await lockExtraction(tx, task);

        if (access.status !== "ACTIVE") {
            return access;
        }

        if (access.processingId === task.metadata.processingId) {
            return null;
        }

        // Clear unpublished links left by a crashed delivery before reusing stable item IDs.
        if (access.workspaceId) {
            await cleanExtractionAttempt(tx, sessionId, {
                derivationId,
                workspaceId: access.workspaceId,
            });
        }

        if (!access.cancelling) {
            await touchStagingSession(tx, sessionId);
        }

        await tx.workflowState.update({
            where: { id: task.context.workflowId },
            data: {
                status: access.cancelling ? "CANCELLING" : "RUNNING",
                data: {
                    ...task.payload,
                    workspaceId: workspace.workspaceId,
                    processingId: task.metadata.processingId,
                },
            },
        });

        return access;
    }, publicationOptions);
}

async function finishExtraction(
    task: ExtractionTask,
    workspace: ExtractionWorkspace,
    outcome: { tree: PreparedTree } | { error: string },
): Promise<ExtractionResult> {
    const { sessionId, itemId, derivationId } = task.payload;
    const { workflowId } = task.context;

    return prisma.$transaction(async (tx) => {
        const access = await lockExtraction(tx, task);

        if (access.status !== "ACTIVE") {
            return access;
        }

        if (access.workspaceId !== workspace.workspaceId) {
            throw new Error("EXTRACTION_WORKSPACE_LOST");
        }

        // The session lock keeps the source stable until publication commits.
        await stagingProtection.release(
            tx,
            preparationOwner(sessionId, workflowId),
            itemId,
        );

        let result: ExtractionResult;

        if (access.cancelling) {
            result = { status: "CANCELLED" };
        } else if ("error" in outcome) {
            result = { status: "FAILED", error: outcome.error };
        } else {
            await touchStagingSession(tx, sessionId);
            await publishDerivation(
                tx,
                sessionId,
                itemId,
                workspace,
                outcome.tree,
            );
            await tx.workflowState.createMany({
                data: outcome.tree.fileIdList.map((id) => ({
                    ...buildAnalysisWorkflow(sessionId, id),
                    status: "SUCCEEDED",
                })),
            });

            result = { status: "SUCCEEDED", derivationId };
        }

        await tx.workflowState.update({
            where: { id: workflowId },
            data: {
                status: result.status,
                lastError: result.status === "FAILED" ? result.error : null,
            },
        });

        return result;
    }, publicationOptions);
}

// A duplicate message cannot replace the workspace of the same live lease.
// Wait without renewing that lease so the dispatcher can recover a dead worker.
async function waitForExtraction(
    task: ExtractionTask,
): Promise<ExtractionResult> {
    const { workflowId } = task.context;
    const { outboxId, processingId } = task.metadata;

    while (true) {
        await delay(2000);

        const row = await prisma.workflowState.findUniqueOrThrow({
            where: { id: workflowId },
        });

        const state = extractionState.parse(row.data);

        if (state.attemptId !== task.payload.attemptId) {
            return { status: "CANCELLED" };
        }

        if (row.status === "SUCCEEDED") {
            return { status: "SUCCEEDED", derivationId: state.derivationId };
        }

        if (row.status === "CANCELLED") {
            return { status: "CANCELLED" };
        }

        if (row.status === "FAILED") {
            return { status: "FAILED", error: row.lastError ?? "解壓縮失敗" };
        }

        const owned = await prisma.outbox.findUnique({
            where: {
                id: outboxId,
                workflowId,
                processingId,
                status: "PROCESSING",
            },
            select: { id: true },
        });

        if (!owned) {
            throw new Error("EXTRACTION_LEASE_LOST");
        }
    }
}

async function processExtraction(task: ExtractionTask) {
    const { sessionId, itemId, derivationId } = task.payload;
    const workspace = { derivationId, workspaceId: randomUUID() };

    const access = await claimExtraction(task, workspace);

    if (!access) {
        return waitForExtraction(task);
    }

    if (access.status !== "ACTIVE") {
        return access;
    }

    const controller = new AbortController();
    const { signal } = controller;

    async function monitorExtraction() {
        while (!signal.aborted) {
            await delay(2000, undefined, { signal });

            const active = await prisma.$transaction(async (tx) => {
                const current = await lockExtraction(tx, task);

                if (
                    current.status !== "ACTIVE" ||
                    current.cancelling ||
                    current.workspaceId !== workspace.workspaceId
                ) {
                    return false;
                }

                await touchStagingSession(tx, sessionId);

                return true;
            });

            if (!active) {
                controller.abort();
            }
        }
    }

    if (access.cancelling) {
        controller.abort();
    }

    const heartbeat = monitorExtraction().catch((error: unknown) =>
        controller.abort(error),
    );

    try {
        signal.throwIfAborted();
        const source = await getPreparationSource(sessionId, itemId, "READY");
        const directory = await createExtractionDirectory(sessionId, workspace);
        const tree = await prepareZipTree(
            source.physicalPath,
            directory,
            derivationId,
            signal,
        );

        signal.throwIfAborted();

        return await finishExtraction(task, workspace, { tree });
    } catch (error) {
        if (!signal.aborted) {
            logger.warn(
                { err: error, workflowId: task.context.workflowId },
                "解壓縮或發布失敗",
            );
        }

        const encrypted =
            error instanceof Error && error.message.includes("Encrypted ZIP");

        return await finishExtraction(task, workspace, {
            error: encrypted ? "尚未支援加密 ZIP" : "解壓或子檔分析失敗",
        });
    } finally {
        controller.abort();

        await heartbeat;
        await prisma.$transaction(
            (tx) => cleanExtractionAttempt(tx, sessionId, workspace),
            publicationOptions,
        );
    }
}

export const extractionProcessor = defineProcessor(
    extractionOperation,
    extractionInput,
    processExtraction,
);
