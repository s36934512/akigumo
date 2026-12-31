import { v7 } from "uuid";
import { z } from "zod";

import { kernelConfig } from "#app/config/kernel.js";
import { driver } from "#app/infrastructure/database/neo4j.js";
import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import { logger } from "#app/infrastructure/logger/index.js";
import {
    getStagingSessionState,
    lockStagingItems,
    lockStagingSession,
    stagingProtection,
} from "#app/modules/staging/index.js";
import { publishWorkflowInTransaction } from "#app/workflow/index.js";

import { CompiledImportPlanSchema } from "../plan.compiled.schema.js";
import { compileImportPlan } from "../plan.compiler.js";
import { ConfirmedImportPlanPayloadSchema } from "../plan.payload.schema.js";
import {
    validateImportPlanBeforeExecution,
    validateImportPlanPreconditionsBeforeExecution,
} from "../plan.validation.js";
import type { ValidationIssue } from "../plan.validation-context.js";
import {
    lockExecutionStaging,
    protectExecutionResources,
    releaseExecutionResources,
} from "./execution.resources.js";
import {
    type OperationProgress,
    operationProgressType,
    progressSchema,
    publicationResultSchema,
    stepOperation,
} from "./execution.schema.js";
import { executionWorkflowType } from "./workflow/execution.machine.js";

export class ImportExecutionError extends Error {
    constructor(
        code: string,
        readonly issueList: ValidationIssue[] = [],
    ) {
        super(code);
    }
}

// Kernel transport exhaustion may never deliver an event to XState. Check only
// the current attempt and its latest step, never an old failed delivery.
async function reconcileInterruptedAttempt(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    executionId: string,
) {
    const active = await tx.importExecution.findFirst({
        where: {
            sessionId,
            id: executionId,
            status: { in: ["PENDING", "RUNNING", "CANCEL_REQUESTED"] },
        },
        select: {
            id: true,
            workflowId: true,
            status: true,
        },
    });

    if (!active) {
        return;
    }

    // The workflow engine appends the next dispatch under this row lock.
    // Read the latest step only after an in-flight result has committed.
    await tx.$queryRaw`
        SELECT id FROM workflow_state 
        WHERE id = ${active.workflowId}::uuid 
        FOR UPDATE
    `;

    const lastStep = await tx.outbox.findFirst({
        where: { workflowId: active.workflowId },
        orderBy: { id: "desc" },
        select: {
            status: true,
            operation: true,
            updatedAt: true,
        },
    });

    if (lastStep?.status === "PENDING" || lastStep?.status === "PROCESSING") {
        return;
    }

    let error: string;

    if (!lastStep) {
        error = "OUTBOX_MISSING";
    } else if (lastStep.status === "FAILED") {
        error = "OUTBOX_FAILED";
    } else if (
        lastStep.operation === "GRAPH_INTENT_CREATED" &&
        lastStep.status === "COMPLETED" &&
        Date.now() - lastStep.updatedAt.getTime() >
            kernelConfig.processingLeaseTimeoutMinutes * 60_000
    ) {
        // No result Outbox arrived. Explicit retry reuses the compiled graph operation ID.
        error = "GRAPH_RESULT_TIMEOUT";
    } else {
        const workflow = await tx.workflowState.findUnique({
            where: { id: active.workflowId },
            select: { lastError: true },
        });

        if (
            workflow &&
            !workflow.lastError &&
            Date.now() - lastStep.updatedAt.getTime() <=
                kernelConfig.processingLeaseTimeoutMinutes * 60_000
        ) {
            return;
        }

        error = workflow ? "WORKFLOW_FAILED" : "WORKFLOW_MISSING";
    }

    const finishedAt = new Date();

    const changed = await tx.importExecution.updateMany({
        where: active,
        data: {
            status:
                active.status === "CANCEL_REQUESTED" ? "CANCELLED" : "FAILED",
            finishedAt,
        },
    });

    if (!changed.count) {
        return;
    }

    if (active.status === "CANCEL_REQUESTED") {
        await releaseExecutionResources(tx, active.id, sessionId);
    }

    const running = await tx.workflowState.findFirst({
        where: {
            correlationId: active.id,
            workflowType: operationProgressType,
            status: "RUNNING",
        },
    });

    if (running) {
        await tx.workflowState.update({
            where: { id: running.id },
            data: {
                status: "FAILED",
                data: {
                    ...progressSchema.parse(running.data),
                    error,
                    processingId: null,
                    finishedAt: finishedAt.toISOString(),
                },
            },
        });
    }
}

export async function recoverImportExecutions() {
    for (const owner of await stagingProtection.listOwners("EXECUTION")) {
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
                    where: { id: ownerId },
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
            logger.warn({ err: error, owner }, "匯入執行保護復原失敗");
        }
    }
}

async function lockSessionPlan(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    planId: string,
) {
    await lockStagingSession(tx, sessionId);

    const snapshot = await tx.importPlan.findFirst({
        where: {
            id: planId,
            sessionId,
        },
        select: {
            status: true,
            payload: true,
            execution: {
                select: { id: true },
            },
        },
    });

    if (snapshot?.execution) {
        await lockExecutionStaging(tx, snapshot.execution.id);
    } else if (snapshot?.status === "CONFIRMED") {
        const { filePlan } = ConfirmedImportPlanPayloadSchema.parse(
            snapshot.payload,
        );

        await lockStagingItems(
            tx,
            sessionId,
            filePlan.flatMap((item) => item.stagingItemIdList),
        );
    }

    await tx.$queryRaw`
        SELECT id FROM import_plan 
        WHERE session_id = ${sessionId}::uuid 
            AND id = ${planId}::uuid 
        FOR UPDATE
    `;

    if (snapshot?.execution) {
        await reconcileInterruptedAttempt(tx, sessionId, snapshot.execution.id);
    }

    const plan = await tx.importPlan.findFirst({
        where: {
            id: planId,
            sessionId,
        },
        include: { execution: true },
    });

    if (!plan) {
        throw new ImportExecutionError("PLAN_NOT_FOUND");
    }

    const session = await getStagingSessionState(tx, sessionId);

    if (!session) {
        throw new ImportExecutionError("SESSION_NOT_OPEN");
    }

    return { ...plan, session };
}

async function startAttempt(
    tx: PrismaTypes.TransactionClient,
    plan: Awaited<ReturnType<typeof lockSessionPlan>>,
    executionId: string,
    index: number,
) {
    if (plan.status !== "CONFIRMED") {
        throw new ImportExecutionError("PLAN_NOT_CONFIRMED");
    }

    if (
        plan.session.status !== "OPEN" ||
        plan.session.expiresAt <= new Date()
    ) {
        throw new ImportExecutionError("SESSION_NOT_OPEN");
    }

    const active = await hasActiveExecution(tx, plan.sessionId);

    if (active) {
        throw new ImportExecutionError("SESSION_EXECUTION_ACTIVE");
    }

    return publishWorkflowInTransaction(tx, {
        workflowType: executionWorkflowType,
        operation: stepOperation,
        payload: { executionId, index },
    });
}

export async function createImportExecution(sessionId: string, planId: string) {
    z.uuid().parse(sessionId);
    z.uuid().parse(planId);
    const original = await prisma.importPlan.findFirst({
        where: {
            id: planId,
            sessionId,
        },
        select: {
            updatedAt: true,
            version: true,
            execution: {
                select: { id: true },
            },
        },
    });

    if (!original) {
        throw new ImportExecutionError("PLAN_NOT_FOUND");
    }

    // Do not hold Session locks while reading the graph or hashing a restored file.
    const validation = original.execution
        ? null
        : await validateImportPlanBeforeExecution(sessionId, planId);

    return prisma.$transaction(
        async (tx) => {
            const plan = await lockSessionPlan(tx, sessionId, planId);

            if (plan.execution) {
                return plan.execution;
            }

            if (
                !validation ||
                original.version !== plan.version ||
                original.updatedAt.getTime() !== plan.updatedAt.getTime()
            ) {
                throw new ImportExecutionError("PLAN_CHANGED");
            }

            if (!validation.valid) {
                throw new ImportExecutionError(
                    "PRE_EXECUTION_FAILED",
                    validation.issueList,
                );
            }

            const id = v7();
            const payload = ConfirmedImportPlanPayloadSchema.parse(
                plan.payload,
            );

            const compiledPlan = await compileImportPlan(
                plan.sessionId,
                payload,
                tx,
            );

            if (!compiledPlan.operationList.length) {
                throw new ImportExecutionError("EMPTY_EXECUTION");
            }

            if (plan.session.expiresAt <= new Date()) {
                throw new ImportExecutionError("SESSION_NOT_OPEN");
            }

            await protectExecutionResources(tx, id, compiledPlan);

            const workflowId = await startAttempt(tx, plan, id, 0);
            const execution = await tx.importExecution.create({
                data: {
                    id,
                    planId,
                    sessionId: plan.sessionId,
                    workflowId,
                    compiledPlan,
                },
            });

            const data: OperationProgress = {
                attemptCount: 0,
                startedAt: null,
                finishedAt: null,
                processingId: null,
                result: null,
                error: null,
            };

            await tx.workflowState.createMany({
                data: compiledPlan.operationList.map(({ operationId }) => ({
                    id: operationId,
                    correlationId: id,
                    workflowType: operationProgressType,
                    status: "PENDING",
                    data,
                })),
            });

            return execution;
        },
        { timeout: 30_000 },
    );
}

export async function retryImportExecution(sessionId: string, planId: string) {
    z.uuid().parse(sessionId);
    z.uuid().parse(planId);
    const original = await prisma.importPlan.findFirst({
        where: {
            id: planId,
            sessionId,
        },
        select: {
            execution: {
                select: {
                    id: true,
                    status: true,
                    compiledPlan: true,
                },
            },
        },
    });

    const execution = original?.execution;

    if (execution?.status !== "FAILED") {
        throw new ImportExecutionError("EXECUTION_NOT_FAILED");
    }

    const { operationList } = CompiledImportPlanSchema.parse(
        execution.compiledPlan,
    );
    const graphOperationIdList = operationList
        .filter(({ type }) => type === "GRAPH_PUBLISH")
        .map(({ operationId }) => operationId);
    const graphReceiptMap = new Map<
        string,
        z.infer<typeof publicationResultSchema>
    >();

    if (graphOperationIdList.length) {
        const { records } = await driver.executeQuery(
            `
                MATCH (op:DomainOperation)
                WHERE op.operationId IN $operationIdList
                  AND op.kind = 'UPLOAD_PUBLISH'
                  AND op.result IS NOT NULL
                RETURN op.operationId AS operationId, op.result AS result
            `,
            { operationIdList: graphOperationIdList },
            { database: "neo4j" },
        );

        for (const record of records) {
            const operationId = z.uuid().parse(record.get("operationId"));
            const rawResult = record.get("result");
            const result = publicationResultSchema.parse(
                typeof rawResult === "string"
                    ? JSON.parse(rawResult)
                    : rawResult,
            );

            if (result.operationId === operationId) {
                graphReceiptMap.set(operationId, result);
            }
        }
    }

    return prisma.$transaction(async (tx) => {
        const plan = await lockSessionPlan(tx, sessionId, planId);

        const persistedExecution = plan.execution;

        if (persistedExecution?.status !== "FAILED") {
            throw new ImportExecutionError("EXECUTION_NOT_FAILED");
        }

        const compiledPlan = CompiledImportPlanSchema.parse(
            persistedExecution.compiledPlan,
        );

        if (compiledPlan.sessionId !== persistedExecution.sessionId) {
            throw new ImportExecutionError("IMPORT_SESSION_MISMATCH");
        }

        const { operationList } = compiledPlan;

        await protectExecutionResources(
            tx,
            persistedExecution.id,
            compiledPlan,
        );

        if (graphReceiptMap.size) {
            const receiptOperationIdList = [...graphReceiptMap.keys()];
            const progressList = await tx.workflowState.findMany({
                where: {
                    id: { in: receiptOperationIdList },
                    correlationId: persistedExecution.id,
                    workflowType: operationProgressType,
                },
            });

            const finishedAt = new Date();

            for (const row of progressList) {
                const result = graphReceiptMap.get(row.id);

                if (!result) {
                    continue;
                }

                const progress = progressSchema.parse(row.data);

                await tx.workflowState.update({
                    where: { id: row.id },
                    data: {
                        status: "SUCCEEDED",
                        data: {
                            ...progress,
                            result,
                            error: null,
                            processingId: null,
                            finishedAt: finishedAt.toISOString(),
                        },
                    },
                });
            }
        }

        const completedList = await tx.workflowState.findMany({
            where: {
                correlationId: persistedExecution.id,
                workflowType: operationProgressType,
                status: "SUCCEEDED",
            },
            select: { id: true },
        });

        const completedSet = new Set(completedList.map(({ id }) => id));
        const index = operationList.findIndex(
            ({ operationId }) => !completedSet.has(operationId),
        );

        if (index < 0) {
            const finishedAt = new Date();

            const completed = await tx.importExecution.update({
                where: {
                    id: persistedExecution.id,
                    status: "FAILED",
                    workflowId: persistedExecution.workflowId,
                },
                data: {
                    status: "SUCCEEDED",
                    finishedAt,
                },
            });

            await releaseExecutionResources(
                tx,
                persistedExecution.id,
                sessionId,
            );

            return completed;
        }

        const requiredPreconditionList = operationList
            .slice(index)
            .flatMap(({ preconditions }) => preconditions);

        const validation = await validateImportPlanPreconditionsBeforeExecution(
            sessionId,
            planId,
            requiredPreconditionList,
        );

        if (!validation.valid) {
            throw new ImportExecutionError(
                "PRE_EXECUTION_FAILED",
                validation.issueList,
            );
        }

        const workflowId = await startAttempt(
            tx,
            plan,
            persistedExecution.id,
            index,
        );

        return tx.importExecution.update({
            where: {
                id: persistedExecution.id,
                status: "FAILED",
                workflowId: persistedExecution.workflowId,
            },
            data: {
                workflowId,
                status: "PENDING",
                finishedAt: null,
            },
        });
    });
}

export async function cancelImportExecution(sessionId: string, planId: string) {
    z.uuid().parse(sessionId);
    z.uuid().parse(planId);

    return prisma.$transaction(async (tx) => {
        await lockStagingSession(tx, sessionId);

        const target = await tx.importExecution.findFirst({
            where: {
                planId,
                sessionId,
            },
            select: { id: true },
        });

        if (!target) {
            throw new ImportExecutionError("EXECUTION_NOT_FOUND");
        }

        await lockExecutionStaging(tx, target.id);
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
                where: { id: execution.workflowId },
                data: {
                    status: "CANCELLED",
                    lastError: null,
                },
            });

            await releaseExecutionResources(tx, execution.id, sessionId);
        }

        return tx.importExecution.findUniqueOrThrow({
            where: { id: execution.id },
        });
    });
}

async function hasActiveExecution(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
) {
    return !!(await tx.importExecution.findFirst({
        where: {
            sessionId,
            status: { in: ["PENDING", "RUNNING", "CANCEL_REQUESTED"] },
        },
        select: { id: true },
    }));
}

export async function getSessionPlanSummary(sessionId: string) {
    const [planCount, currentExecution] = await Promise.all([
        prisma.importPlan.count({ where: { sessionId } }),
        prisma.importExecution.findFirst({
            where: { sessionId },
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                planId: true,
                status: true,
                workflowId: true,
            },
        }),
    ]);

    return { planCount, currentExecution };
}
