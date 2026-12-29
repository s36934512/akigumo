import type { Prisma } from "#app/generated/prisma/client.js";
import { prisma } from "#app/infrastructure/database/prisma.js";

interface PublishWorkflowOptions {
    workflowType: string;
    operation: string;
    payload: Prisma.InputJsonValue;
}

interface PublishOperationOptions {
    workflowId: string;
    operation: string;
    payload: Prisma.InputJsonValue;
}

export async function publishWorkflow(
    options: PublishWorkflowOptions,
): Promise<string> {
    return prisma.$transaction((tx) =>
        publishWorkflowInTransaction(tx, options),
    );
}

export async function publishWorkflowInTransaction(
    tx: Prisma.TransactionClient,
    { workflowType, operation, payload }: PublishWorkflowOptions,
): Promise<string> {
    const { id: workflowId } = await tx.workflowState.create({
        data: {
            workflowType,
            status: "INIT",
        },
        select: { id: true },
    });

    await tx.outbox.create({
        data: {
            workflowId,
            operation,
            payload,
        },
        select: { id: true },
    });

    return workflowId;
}

export async function publishOperation(
    options: PublishOperationOptions,
): Promise<void> {
    await prisma.outbox.create({
        data: options,
        select: { id: true },
    });
}
