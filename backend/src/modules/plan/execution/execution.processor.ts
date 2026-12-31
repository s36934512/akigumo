import type { JSONType } from "zod";

import { kernelConfig } from "#app/config/kernel.js";
import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import { defineProcessor, type Task } from "#app/kernel/index.js";

import { CompiledImportPlanSchema } from "../plan.compiled.schema.js";
import { dispatchImportOperation } from "./execution.dispatch.js";
import {
    lockExecutionStaging,
    releaseExecutionResources,
    requireExecutionResources,
} from "./execution.resources.js";
import {
    type ExecutionStep,
    operationProgressType,
    progressSchema,
    publicationKeySchema,
    type StepResult,
    stepOperation,
    stepSchema,
} from "./execution.schema.js";

async function lockStep(
    tx: PrismaTypes.TransactionClient,
    task: Task<ExecutionStep>,
) {
    const { outboxId, processingId } = task.metadata;
    const { workflowId } = task.context;
    const { executionId } = task.payload;

    await lockExecutionStaging(tx, executionId);

    const owned = await tx.$queryRaw<unknown[]>`
        SELECT id FROM outbox 
        WHERE id = ${outboxId} 
            AND workflow_id = ${workflowId}::uuid
            AND processing_id = ${processingId}::uuid 
            AND status = 'PROCESSING' 
        FOR UPDATE
    `;

    if (!owned.length) {
        throw new Error("Import step no longer owns its Outbox");
    }

    await tx.$queryRaw`
        SELECT id FROM import_execution 
        WHERE id = ${executionId}::uuid 
        FOR UPDATE
    `;
}

function completedStep(
    step: ExecutionStep,
    count: number,
): Exclude<StepResult, { status: "PUBLISH" }> {
    const index = step.index + 1;

    return index === count
        ? { status: "SUCCEEDED" }
        : {
              status: "CONTINUE",
              next: {
                  executionId: step.executionId,
                  index,
              },
          };
}

async function claimStep(task: Task<ExecutionStep>) {
    const { executionId, index } = task.payload;

    return prisma.$transaction(async (tx) => {
        await lockStep(tx, task);

        const execution = await tx.importExecution.findUniqueOrThrow({
            where: { id: executionId },
        });

        if (execution.workflowId !== task.context.workflowId) {
            return { error: "SUPERSEDED_ATTEMPT" };
        }

        const compiledPlan = CompiledImportPlanSchema.parse(
            execution.compiledPlan,
        );
        const { sessionId, operationList } = compiledPlan;

        if (sessionId !== execution.sessionId) {
            throw new Error("IMPORT_SESSION_MISMATCH");
        }

        if (execution.status === "CANCELLED") {
            return { cancelled: true };
        }

        const operation = operationList[index];

        if (!operation) {
            throw new Error("Invalid import step");
        }

        const where = {
            id: operation.operationId,
            correlationId: executionId,
            workflowType: operationProgressType,
        };

        const row = await tx.workflowState.findUniqueOrThrow({ where });

        const progress = progressSchema.parse(row.data);

        if (row.status === "SUCCEEDED") {
            return {
                completed: completedStep(task.payload, operationList.length),
            };
        }

        await requireExecutionResources(tx, executionId, compiledPlan);

        if (execution.status === "CANCEL_REQUESTED") {
            await tx.importExecution.update({
                where: { id: execution.id },
                data: {
                    status: "CANCELLED",
                    finishedAt: new Date(),
                },
            });

            await releaseExecutionResources(tx, executionId, sessionId);

            return { cancelled: true };
        }

        if (execution.status !== "PENDING" && execution.status !== "RUNNING") {
            return { error: progress.error ?? execution.status };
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
            operation,
            plan: compiledPlan,
            sessionId,
            where,
            count: operationList.length,
        };
    });
}

async function processExecutionStep(
    task: Task<ExecutionStep>,
): Promise<StepResult> {
    const claim = await claimStep(task);

    if (claim.completed) {
        return claim.completed;
    }

    if (claim.cancelled) {
        return { status: "CANCELLED" };
    }
    if (!claim.operation) {
        return { status: "FAILED", error: claim.error ?? "STALE_OPERATION" };
    }

    const { operation, sessionId, where, count } = claim;
    const { executionId } = task.payload;
    const timeout =
        operation.type.startsWith("FILE_") ||
        operation.type.startsWith("MANIFEST_")
            ? kernelConfig.processingLeaseTimeoutMinutes * 60_000
            : 30_000;

    // Keep the claim durable across crashes. Serialize duplicates through result commit.
    return prisma.$transaction(
        async (tx): Promise<StepResult> => {
            const signal = AbortSignal.timeout(timeout - 5_000);

            await lockStep(tx, task);

            const row = await tx.workflowState.findUniqueOrThrow({ where });

            const progress = progressSchema.parse(row.data);

            if (row.status === "SUCCEEDED") {
                return completedStep(task.payload, count);
            }

            if (
                row.status !== "RUNNING" ||
                progress.processingId !== task.metadata.processingId
            ) {
                return {
                    status: "FAILED",
                    error: progress.error ?? "STALE_OPERATION",
                };
            }

            const owner = {
                id: executionId,
                workflowId: task.context.workflowId,
            } satisfies PrismaTypes.ImportExecutionWhereUniqueInput;

            const execution = await tx.importExecution.findUniqueOrThrow({
                where: owner,
                select: {
                    id: true,
                    status: true,
                },
            });

            if (execution.status === "CANCEL_REQUESTED") {
                await tx.importExecution.update({
                    where: { id: executionId },
                    data: {
                        status: "CANCELLED",
                        finishedAt: new Date(),
                    },
                });

                await releaseExecutionResources(tx, executionId, sessionId);

                return { status: "CANCELLED" };
            }

            if (execution.status !== "RUNNING") {
                throw new Error("IMPORT_EXECUTION_NOT_RUNNING");
            }

            await requireExecutionResources(tx, executionId, claim.plan);

            const dependencyList = await tx.workflowState.findMany({
                where: {
                    correlationId: executionId,
                    workflowType: operationProgressType,
                    id: { in: operation.dependencyIdList },
                    status: "SUCCEEDED",
                },
                select: {
                    id: true,
                    data: true,
                },
            });

            const dependencyResultMap = new Map<string, JSONType>();

            for (const dependency of dependencyList) {
                dependencyResultMap.set(
                    dependency.id,
                    progressSchema.parse(dependency.data).result,
                );
            }

            const outcome = operation.dependencyIdList.every((id) =>
                dependencyResultMap.has(id),
            )
                ? await dispatchImportOperation({
                      tx,
                      signal,
                      executionId,
                      sessionId,
                      plan: claim.plan,
                      operation,
                      dependencyResultMap,
                  })
                : { result: null, error: "DEPENDENCY_NOT_SUCCEEDED" };

            if (operation.type === "GRAPH_PUBLISH" && !outcome.error) {
                // The step only prepared the intent. The Python result completes this operation.
                return {
                    status: "PUBLISH",
                    key: publicationKeySchema.parse(outcome.result),
                };
            }

            const finishedAt = new Date();

            await tx.workflowState.update({
                where,
                data: {
                    status: outcome.error ? "FAILED" : "SUCCEEDED",
                    data: {
                        ...progress,
                        ...outcome,
                        processingId: null,
                        finishedAt: finishedAt.toISOString(),
                    },
                },
            });

            const result: StepResult = outcome.error
                ? { status: "FAILED", error: outcome.error }
                : completedStep(task.payload, count);

            if (result.status !== "CONTINUE") {
                await tx.importExecution.update({
                    where: owner,
                    data: {
                        status: result.status,
                        finishedAt,
                    },
                });

                if (
                    result.status === "SUCCEEDED" ||
                    result.status === "CANCELLED"
                ) {
                    await releaseExecutionResources(tx, executionId, sessionId);
                }
            }

            return result;
        },
        { timeout },
    );
}

export const executionProcessor = defineProcessor(
    stepOperation,
    stepSchema,
    processExecutionStep,
);
