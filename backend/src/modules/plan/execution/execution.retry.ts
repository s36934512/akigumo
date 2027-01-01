import { z } from "zod";

import { prisma } from "#app/infrastructure/database/prisma.js";

import { CompiledImportPlanSchema } from "../plan.compiled.schema.js";
import { validateImportPlanPreconditionsBeforeExecution } from "../plan.validation.js";
import { lockSessionPlan, startExecutionAttempt } from "./execution.attempt.js";
import { ImportExecutionError } from "./execution.error.js";
import {
    completeGraphReceiptWorkflow,
    getGraphReceiptMap,
    reconcileGraphReceipts,
} from "./execution.receipt.js";
import {
    protectExecutionResources,
    releaseExecutionResources,
} from "./execution.resources.js";
import { IMPORT_OPERATION_PROGRESS_TYPE } from "./execution.schema.js";

export async function retryImportExecution(sessionId: string, planId: string) {
    z.uuid().parse(sessionId);
    z.uuid().parse(planId);

    const originalPlan = await prisma.importPlan.findFirst({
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

    const originalExecution = originalPlan?.execution;

    if (originalExecution?.status !== "FAILED") {
        throw new ImportExecutionError("EXECUTION_NOT_FAILED");
    }

    const originalCompiledPlan = CompiledImportPlanSchema.parse(
        originalExecution.compiledPlan,
    );

    const graphOperationIdList = originalCompiledPlan.operationList
        .filter(({ type }) => type === "GRAPH_PUBLISH")
        .map(({ operationId }) => operationId);

    const graphReceiptMap = await getGraphReceiptMap(graphOperationIdList);

    return prisma.$transaction(async (tx) => {
        const plan = await lockSessionPlan(tx, sessionId, planId);

        const execution = plan.execution;

        if (execution?.status !== "FAILED") {
            throw new ImportExecutionError("EXECUTION_NOT_FAILED");
        }

        const compiledPlan = CompiledImportPlanSchema.parse(
            execution.compiledPlan,
        );

        if (compiledPlan.sessionId !== execution.sessionId) {
            throw new ImportExecutionError("IMPORT_SESSION_MISMATCH");
        }

        const { operationList } = compiledPlan;

        await protectExecutionResources(tx, execution.id, compiledPlan);

        await reconcileGraphReceipts(tx, execution.id, graphReceiptMap);

        const completedOperationList = await tx.workflowState.findMany({
            where: {
                correlationId: execution.id,
                workflowType: IMPORT_OPERATION_PROGRESS_TYPE,
                status: "SUCCEEDED",
            },
            select: {
                id: true,
            },
        });

        const completedOperationIdSet = new Set(
            completedOperationList.map(({ id }) => id),
        );

        const index = operationList.findIndex(
            ({ operationId }) => !completedOperationIdSet.has(operationId),
        );

        if (index < 0) {
            const finishedAt = new Date();

            const lastOperation = operationList.at(-1);

            if (
                lastOperation?.type === "GRAPH_PUBLISH" &&
                graphReceiptMap.has(lastOperation.operationId)
            ) {
                await completeGraphReceiptWorkflow(
                    tx,
                    execution.id,
                    execution.workflowId,
                    lastOperation.operationId,
                );
            }

            const completedExecution = await tx.importExecution.update({
                where: {
                    id: execution.id,
                    status: "FAILED",
                    workflowId: execution.workflowId,
                },
                data: {
                    status: "SUCCEEDED",
                    finishedAt,
                },
            });

            await releaseExecutionResources(tx, execution.id, sessionId);

            return completedExecution;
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

        const workflowId = await startExecutionAttempt(
            tx,
            plan,
            execution.id,
            index,
        );

        return tx.importExecution.update({
            where: {
                id: execution.id,
                status: "FAILED",
                workflowId: execution.workflowId,
            },
            data: {
                workflowId,
                status: "PENDING",
                finishedAt: null,
            },
        });
    });
}
