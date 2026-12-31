import { getSessionPlanSummary } from "#app/modules/plan/index.js";
import { getPreparationStatus } from "#app/modules/preparation/index.js";

export const stagingLifecycle = {
    async getSummary(sessionId: string) {
        const [summary, preparationStatus] = await Promise.all([
            getSessionPlanSummary(sessionId),
            getPreparationStatus(sessionId),
        ]);

        return { ...summary, preparationStatus };
    },
};
