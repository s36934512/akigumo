import { createRouter } from "#app/infrastructure/http/router.js";

import {
    cancelPlanRoute,
    confirmPlanRoute,
    createPlanRoute,
    getPlanRoute,
    listPlansRoute,
    updatePlanRoute,
    validatePlanRoute,
} from "./plan.management.route.js";
import {
    cancelImportPlanManagement,
    confirmImportPlanManagement,
    createImportPlan,
    getImportPlan,
    listImportPlans,
    updateImportPlan,
    validateImportPlanManagement,
} from "./plan.management.service.js";

export const importPlanManagementRouter = createRouter()
    .openapi(createPlanRoute, async (c) => {
        const { sessionId } = c.req.valid("param");

        return c.json(
            await createImportPlan(sessionId, c.req.valid("json").payload),
            201,
        );
    })

    .openapi(listPlansRoute, async (c) => {
        const { sessionId } = c.req.valid("param");
        const { page, pageSize, status } = c.req.valid("query");

        return c.json(
            await listImportPlans(sessionId, page, pageSize, status),
            200,
        );
    })

    .openapi(getPlanRoute, async (c) => {
        const { sessionId, planId } = c.req.valid("param");

        return c.json(await getImportPlan(sessionId, planId), 200);
    })

    .openapi(updatePlanRoute, async (c) => {
        const { sessionId, planId } = c.req.valid("param");
        const { version, payload } = c.req.valid("json");

        return c.json(
            await updateImportPlan(sessionId, planId, version, payload),
            200,
        );
    })

    .openapi(validatePlanRoute, async (c) => {
        const { sessionId, planId } = c.req.valid("param");

        return c.json(
            await validateImportPlanManagement(sessionId, planId),
            200,
        );
    })

    .openapi(confirmPlanRoute, async (c) => {
        const { sessionId, planId } = c.req.valid("param");

        return c.json(
            await confirmImportPlanManagement(sessionId, planId),
            200,
        );
    })

    .openapi(cancelPlanRoute, async (c) => {
        const { sessionId, planId } = c.req.valid("param");

        return c.json(await cancelImportPlanManagement(sessionId, planId), 200);
    });
