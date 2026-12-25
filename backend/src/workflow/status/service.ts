import { prisma } from "#app/infrastructure/database/prisma.js";
import type { WorkflowStatus } from "./schema.js";

export async function getWorkflowStatus({
    workflowId,
    workflowType,
}: {
    workflowId: string;
    workflowType: string;
}): Promise<WorkflowStatus | null> {
    const state = await prisma.workflowState.findUnique({
        where: { id: workflowId, workflowType },
        select: { status: true, lastError: true },
    });

    if (!state) return null;
    if (state.status === "SUCCESS") return "SUCCESS";
    if (state.status === "FAILED" || state.lastError) return "FAILED";
    return "PENDING";
}
