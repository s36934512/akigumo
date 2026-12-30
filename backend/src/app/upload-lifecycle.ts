import {
    type PrismaTypes,
    prisma,
} from "#app/infrastructure/database/prisma.js";
import {
    getSessionPlanSummary,
    hasActiveExecution,
    isExecutionResourceProtected,
} from "#app/modules/plan/index.js";
import {
    enqueueAnalysis,
    getPreparationStatus,
    hasActivePreparation,
} from "#app/modules/preparation/index.js";

export async function isStagingInUse(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
) {
    return (
        (await isExecutionResourceProtected(tx, sessionId)) ||
        hasActivePreparation(tx, sessionId)
    );
}

export const uploadLifecycle = {
    isProtected: isExecutionResourceProtected,
    enqueueAnalysis,
    hasActiveExecution,
    async getSummary(sessionId: string) {
        const [summary, preparationStatus, resourceProtected] =
            await Promise.all([
                getSessionPlanSummary(sessionId),
                getPreparationStatus(sessionId),
                isExecutionResourceProtected(prisma, sessionId),
            ]);
        return { ...summary, preparationStatus, resourceProtected };
    },
};
