import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";
import type { Task } from "#app/kernel/index.js";

import { lockExecutionStaging } from "./execution.resources.js";
import type { ExecutionStep } from "./execution.schema.js";

export async function lockExecutionStep(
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
