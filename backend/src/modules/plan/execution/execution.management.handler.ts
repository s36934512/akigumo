import { createRouter } from "#app/infrastructure/http/router.js";

import {
    cancelExecutionRoute,
    createExecutionRoute,
    getExecutionProgressRoute,
    getExecutionRoute,
    retryExecutionRoute,
} from "./execution.management.route.js";
import {
    cancelSessionExecution,
    createSessionExecution,
    getExecution,
    getExecutionProgress,
    retrySessionExecution,
} from "./execution.management.service.js";

export const importExecutionManagementRouter = createRouter()
    .openapi(createExecutionRoute, async (c) => {
        const { sessionId, planId } = c.req.valid("param");

        return c.json(await createSessionExecution(sessionId, planId), 201);
    })

    .openapi(getExecutionRoute, async (c) => {
        const { sessionId, executionId } = c.req.valid("param");

        return c.json(await getExecution(sessionId, executionId), 200);
    })

    .openapi(getExecutionProgressRoute, async (c) => {
        const { sessionId, executionId } = c.req.valid("param");

        return c.json(await getExecutionProgress(sessionId, executionId), 200);
    })

    .openapi(retryExecutionRoute, async (c) => {
        const { sessionId, planId } = c.req.valid("param");

        return c.json(await retrySessionExecution(sessionId, planId), 200);
    })

    .openapi(cancelExecutionRoute, async (c) => {
        const { sessionId, planId } = c.req.valid("param");

        return c.json(await cancelSessionExecution(sessionId, planId), 200);
    });
