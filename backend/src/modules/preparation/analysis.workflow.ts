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
    getPreparationSource,
    lockStagingItems,
    publishItemMetadata,
    stagingProtection,
    touchStagingSession,
} from "#app/modules/staging/index.js";
import type { MachineContext } from "#app/workflow/index.js";

import {
    analyzeStagedFile,
    type FileAnalysis,
} from "./preparation.analysis.js";
import {
    type AnalysisInput,
    analysisInput,
    analysisOperation,
    analysisWorkflowType,
} from "./preparation.schema.js";
import { enqueueExtraction, preparationOwner } from "./preparation.store.js";

type AnalysisTask = Task<AnalysisInput>;
type AnalysisContext = AnalysisInput & MachineContext;
type Transaction = PrismaTypes.TransactionClient;

const analysisResult = z.object({
    data: z.discriminatedUnion("status", [
        z.object({ status: z.literal("SUCCEEDED") }),
        z.object({ status: z.literal("FAILED"), error: z.string() }),
    ]),
});
type AnalysisResult = z.infer<typeof analysisResult>["data"];

export const analysisMachine = createMachine({
    id: "preparationAnalysis",
    initial: "RUNNING",
    context: ({ input }): AnalysisContext => ({
        ...analysisInput.parse(input),
        error: null,
        nextIntent: null,
    }),
    states: {
        RUNNING: {
            on: {
                [`${analysisOperation}_SUCCEEDED`]: [
                    {
                        guard: ({ event }) =>
                            analysisResult.parse(event).data.status ===
                            "SUCCEEDED",
                        target: "SUCCEEDED",
                    },
                    {
                        target: "FAILED",
                        actions: assign(({ event }) => {
                            const result = analysisResult.parse(event).data;
                            return {
                                error:
                                    result.status === "FAILED"
                                        ? result.error
                                        : null,
                            };
                        }),
                    },
                ],
                [`${analysisOperation}_FAILED`]: {
                    target: "FAILED",
                    actions: assign({ error: "分析任務執行失敗" }),
                },
            },
        },
        SUCCEEDED: { type: "final" },
        FAILED: { type: "final" },
    },
});

// Lock in the same order during claim, heartbeat and publication. A delivery
// retry after a committed publication must replay its result without reading the file.
async function lockAnalysis(
    tx: Transaction,
    task: AnalysisTask,
): Promise<AnalysisResult | null> {
    const { sessionId, itemId, attemptId } = task.payload;
    const { workflowId } = task.context;
    const { outboxId, processingId } = task.metadata;

    await lockStagingItems(tx, sessionId, [itemId]);

    const lease = await tx.outbox.updateMany({
        where: {
            id: outboxId,
            workflowId,
            processingId,
            operation: analysisOperation,
            status: "PROCESSING",
        },
        data: { processingStartedAt: new Date() },
    });

    if (!lease.count) {
        throw new Error("ANALYSIS_LEASE_LOST");
    }

    const row = await tx.workflowState.findUniqueOrThrow({
        where: {
            id: workflowId,
            correlationId: sessionId,
            workflowType: analysisWorkflowType,
        },
    });

    const input = analysisInput.parse(row.data);

    if (input.attemptId !== attemptId) {
        return { status: "FAILED", error: "分析任務已被取代" };
    }

    if (input.itemId !== itemId || input.sessionId !== sessionId) {
        throw new Error("ANALYSIS_TARGET_MISMATCH");
    }

    if (row.status === "SUCCEEDED") {
        return { status: "SUCCEEDED" };
    }

    if (row.status === "FAILED") {
        return { status: "FAILED", error: row.lastError ?? "檔案分析失敗" };
    }

    if (row.status !== "PENDING" && row.status !== "RUNNING") {
        throw new Error("INVALID_ANALYSIS_STATE");
    }

    await stagingProtection.requireTargets(
        tx,
        preparationOwner(sessionId, workflowId),
        [itemId],
    );

    return null;
}

async function renewAnalysis(task: AnalysisTask) {
    return prisma.$transaction(async (tx) => {
        const previous = await lockAnalysis(tx, task);

        if (previous) {
            return previous;
        }

        await touchStagingSession(tx, task.payload.sessionId);
        await tx.workflowState.updateMany({
            where: {
                id: task.context.workflowId,
                status: "PENDING",
            },
            data: { status: "RUNNING" },
        });

        return null;
    });
}

async function finishAnalysis(
    task: AnalysisTask,
    analysis: FileAnalysis | null,
): Promise<AnalysisResult> {
    const { sessionId, itemId } = task.payload;
    const { workflowId } = task.context;

    return prisma.$transaction(async (tx) => {
        const previous = await lockAnalysis(tx, task);

        if (previous) {
            return previous;
        }

        if (analysis) {
            const item = await publishItemMetadata(
                tx,
                sessionId,
                itemId,
                analysis,
            );

            if (item.origin === "UPLOAD" && item.extensionCode === "zip") {
                await enqueueExtraction(tx, sessionId, itemId);
            }
        }

        // Persist the outcome with the resource change, before Kernel result delivery.
        const result: AnalysisResult = analysis
            ? { status: "SUCCEEDED" }
            : { status: "FAILED", error: "檔案分析失敗" };

        await tx.workflowState.update({
            where: { id: workflowId },
            data: {
                status: result.status,
                lastError: result.status === "FAILED" ? result.error : null,
            },
        });

        await stagingProtection.release(
            tx,
            preparationOwner(sessionId, workflowId),
            itemId,
        );

        return result;
    });
}

async function processAnalysis(task: AnalysisTask) {
    const { sessionId, itemId } = task.payload;

    const previous = await renewAnalysis(task);

    if (previous) {
        return previous;
    }

    const controller = new AbortController();
    const { signal } = controller;

    async function renewLease() {
        while (!signal.aborted) {
            await delay(10_000, undefined, { signal });

            if (await renewAnalysis(task)) {
                controller.abort();
            }
        }
    }

    const heartbeat = renewLease().catch((error: unknown) =>
        controller.abort(error),
    );

    try {
        const file = await getPreparationSource(sessionId, itemId, "AVAILABLE");
        const analysis = await analyzeStagedFile(file, signal);

        signal.throwIfAborted();

        return await finishAnalysis(task, analysis);
    } catch (error) {
        if (signal.aborted) {
            throw error;
        }

        logger.warn(
            { err: error, workflowId: task.context.workflowId },
            "暫存檔案分析失敗",
        );

        return await finishAnalysis(task, null);
    } finally {
        controller.abort();

        await heartbeat;
    }
}

export const analysisProcessor = defineProcessor(
    analysisOperation,
    analysisInput,
    processAnalysis,
);
