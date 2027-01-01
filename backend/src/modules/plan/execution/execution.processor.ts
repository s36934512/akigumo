import type { JSONType } from "zod";

import { kernelConfig } from "#app/config/kernel.js";
import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import { defineProcessor, type Task } from "#app/kernel/index.js";

import { claimExecutionStep } from "./execution.claim.js";
import { dispatchImportOperation } from "./execution.dispatch.js";
import { lockExecutionStep } from "./execution.lock.js";
import {
    releaseExecutionResources,
    requireExecutionResources,
} from "./execution.resources.js";
import {
    type ExecutionStep,
    IMPORT_EXECUTION_STEP,
    IMPORT_OPERATION_PROGRESS_TYPE,
    progressSchema,
    type StepResult,
    stepSchema,
} from "./execution.schema.js";

const DEFAULT_OPERATION_TIMEOUT_MS = 30_000;
const OPERATION_TIMEOUT_BUFFER_MS = 5_000;

function getCompletedStep(
    step: ExecutionStep,
    operationCount: number,
): Exclude<StepResult, { status: "PUBLISH" }> {
    const index = step.index + 1;

    return index === operationCount
        ? { status: "SUCCEEDED" }
        : {
              status: "CONTINUE",
              next: {
                  executionId: step.executionId,
                  index,
              },
          };
}

async function getDependencyResultMap(
    tx: PrismaTypes.TransactionClient,
    executionId: string,
    dependencyIdList: string[],
): Promise<Map<string, JSONType>> {
    const dependencyList = await tx.workflowState.findMany({
        where: {
            correlationId: executionId,
            workflowType: IMPORT_OPERATION_PROGRESS_TYPE,
            id: { in: dependencyIdList },
            status: "SUCCEEDED",
        },
        select: {
            id: true,
            data: true,
        },
    });

    return new Map(
        dependencyList.map((dependency) => [
            dependency.id,
            progressSchema.parse(dependency.data).result,
        ]),
    );
}

async function processExecutionStep(
    task: Task<ExecutionStep>,
): Promise<StepResult> {
    const claim = await claimExecutionStep(task);

    switch (claim.status) {
        case "COMPLETED":
            return getCompletedStep(task.payload, claim.operationCount);

        case "CANCELLED":
            return { status: "CANCELLED" };

        case "FAILED":
            return {
                status: "FAILED",
                error: claim.error,
            };

        case "CLAIMED":
            break;
    }

    const { operation, plan, sessionId, where, operationCount } = claim;

    const { executionId } = task.payload;

    const timeout =
        operation.type.startsWith("FILE_") ||
        operation.type.startsWith("MANIFEST_")
            ? kernelConfig.processingLeaseTimeoutMinutes * 60_000
            : DEFAULT_OPERATION_TIMEOUT_MS;

    // Keep the claim durable across crashes.
    // Serialize duplicates through result commit.
    return prisma.$transaction(
        async (tx): Promise<StepResult> => {
            const signal = AbortSignal.timeout(
                timeout - OPERATION_TIMEOUT_BUFFER_MS,
            );

            await lockExecutionStep(tx, task);

            const row = await tx.workflowState.findUniqueOrThrow({
                where,
            });

            const progress = progressSchema.parse(row.data);

            if (row.status === "SUCCEEDED") {
                return getCompletedStep(task.payload, operationCount);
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

            await requireExecutionResources(tx, executionId, plan);

            const dependencyResultMap = await getDependencyResultMap(
                tx,
                executionId,
                operation.dependencyIdList,
            );

            const outcome = operation.dependencyIdList.every((id) =>
                dependencyResultMap.has(id),
            )
                ? await dispatchImportOperation({
                      tx,
                      signal,
                      executionId,
                      sessionId,
                      plan,
                      operation,
                      dependencyResultMap,
                  })
                : {
                      result: null,
                      error: "DEPENDENCY_NOT_SUCCEEDED",
                  };

            if ("key" in outcome && outcome.key) {
                // The step only prepared the intent.
                // The Python result completes this operation.
                return {
                    status: "PUBLISH",
                    key: outcome.key,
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
                ? {
                      status: "FAILED",
                      error: outcome.error,
                  }
                : getCompletedStep(task.payload, operationCount);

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
    IMPORT_EXECUTION_STEP,
    stepSchema,
    processExecutionStep,
);
