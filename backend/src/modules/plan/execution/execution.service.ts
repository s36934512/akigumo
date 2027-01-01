import { prisma } from "#app/infrastructure/database/prisma.js";

export { cancelImportExecution } from "./execution.cancel.js";
export { createImportExecution } from "./execution.create.js";
export {
    ImportExecutionError,
    type ImportExecutionErrorCode,
} from "./execution.error.js";
export { recoverImportExecutions } from "./execution.recovery.js";
export { retryImportExecution } from "./execution.retry.js";

export async function getSessionPlanSummary(sessionId: string) {
    const [planCount, currentExecution] = await Promise.all([
        prisma.importPlan.count({
            where: { sessionId },
        }),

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

    return {
        planCount,
        currentExecution,
    };
}
