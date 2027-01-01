import { v7 } from "uuid";
import { z } from "zod";

import { prisma } from "#app/infrastructure/database/prisma.js";

import { compileImportPlan } from "../plan.compiler.js";
import { ConfirmedImportPlanPayloadSchema } from "../plan.payload.schema.js";
import { validateImportPlanBeforeExecution } from "../plan.validation.js";
import { lockSessionPlan, startExecutionAttempt } from "./execution.attempt.js";
import { ImportExecutionError } from "./execution.error.js";
import { protectExecutionResources } from "./execution.resources.js";
import {
    IMPORT_OPERATION_PROGRESS_TYPE,
    type OperationProgress,
} from "./execution.schema.js";

const CREATE_EXECUTION_TIMEOUT_MS = 30_000;

export async function createImportExecution(sessionId: string, planId: string) {
    z.uuid().parse(sessionId);
    z.uuid().parse(planId);

    const originalPlan = await prisma.importPlan.findFirst({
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

    if (!originalPlan) {
        throw new ImportExecutionError("PLAN_NOT_FOUND");
    }

    // Do not hold Session locks while reading the graph
    // or hashing a restored file.
    const validation = originalPlan.execution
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
                originalPlan.version !== plan.version ||
                originalPlan.updatedAt.getTime() !== plan.updatedAt.getTime()
            ) {
                throw new ImportExecutionError("PLAN_CHANGED");
            }

            if (!validation.valid) {
                throw new ImportExecutionError(
                    "PRE_EXECUTION_FAILED",
                    validation.issueList,
                );
            }

            const executionId = v7();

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

            await protectExecutionResources(tx, executionId, compiledPlan);

            const workflowId = await startExecutionAttempt(
                tx,
                plan,
                executionId,
                0,
            );

            const execution = await tx.importExecution.create({
                data: {
                    id: executionId,
                    planId,
                    sessionId: plan.sessionId,
                    workflowId,
                    compiledPlan,
                },
            });

            const progress: OperationProgress = {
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
                    correlationId: executionId,
                    workflowType: IMPORT_OPERATION_PROGRESS_TYPE,
                    status: "PENDING",
                    data: progress,
                })),
            });

            return execution;
        },
        {
            timeout: CREATE_EXECUTION_TIMEOUT_MS,
        },
    );
}
