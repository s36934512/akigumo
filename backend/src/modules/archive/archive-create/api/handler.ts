import { createRouter } from "#app/infrastructure/http/router.js";

import { publishWorkflow } from "#app/workflow/index.js";

import { ARCHIVE_CREATE } from "../core/processor/create.js";
import { WORKFLOW_TYPE } from "../machine/machine.js";
import { route } from "./route.js";

export const archiveCreateRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ARCHIVE_CREATE,
        payload,
    });

    return c.json({ workflowId }, 202);
});
