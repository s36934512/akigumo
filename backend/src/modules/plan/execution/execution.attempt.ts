import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";
import {
    getStagingSessionState,
    lockStagingItems,
    lockStagingSession,
} from "#app/modules/staging/index.js";
import { publishWorkflowInTransaction } from "#app/workflow/index.js";

import { ConfirmedImportPlanPayloadSchema } from "../plan.payload.schema.js";
import { ImportExecutionError } from "./execution.error.js";
import { reconcileInterruptedAttempt } from "./execution.recovery.js";
import { lockExecutionStaging } from "./execution.resources.js";
import { IMPORT_EXECUTION_STEP } from "./execution.schema.js";
import { IMPORT_EXECUTION_WORKFLOW_TYPE } from "./workflow/execution.machine.js";

export async function lockSessionPlan(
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
                select: {
                    id: true,
                },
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
        include: {
            execution: true,
        },
    });

    if (!plan) {
        throw new ImportExecutionError("PLAN_NOT_FOUND");
    }

    const session = await getStagingSessionState(tx, sessionId);

    if (!session) {
        throw new ImportExecutionError("SESSION_NOT_OPEN");
    }

    return {
        ...plan,
        session,
    };
}

type LockedSessionPlan = Awaited<ReturnType<typeof lockSessionPlan>>;

async function hasActiveExecution(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
) {
    const execution = await tx.importExecution.findFirst({
        where: {
            sessionId,
            status: {
                in: ["PENDING", "RUNNING", "CANCEL_REQUESTED"],
            },
        },
        select: {
            id: true,
        },
    });

    return execution !== null;
}

export async function startExecutionAttempt(
    tx: PrismaTypes.TransactionClient,
    plan: LockedSessionPlan,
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

    if (await hasActiveExecution(tx, plan.sessionId)) {
        throw new ImportExecutionError("SESSION_EXECUTION_ACTIVE");
    }

    return publishWorkflowInTransaction(tx, {
        workflowType: IMPORT_EXECUTION_WORKFLOW_TYPE,
        operation: IMPORT_EXECUTION_STEP,
        payload: {
            executionId,
            index,
        },
    });
}
