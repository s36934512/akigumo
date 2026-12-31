import { createRouter } from "#app/infrastructure/http/router.js";

import {
    cancelRoute,
    extractRoute,
    listTasksRoute,
    retryRoute,
} from "./preparation.route.js";
import {
    changeTask,
    listTasks,
    requestExtraction,
} from "./preparation.store.js";

export const preparationRouter = createRouter()
    .openapi(listTasksRoute, async (c) =>
        c.json(await listTasks(c.req.valid("param").sessionId), 200),
    )

    .openapi(extractRoute, async (c) => {
        const { sessionId, itemId } = c.req.valid("param");

        return c.json(await requestExtraction(sessionId, itemId), 200);
    })

    .openapi(retryRoute, async (c) =>
        c.json(await changeTask(c.req.valid("param"), "retry"), 200),
    )
    .openapi(cancelRoute, async (c) =>
        c.json(await changeTask(c.req.valid("param"), "cancel"), 200),
    );
