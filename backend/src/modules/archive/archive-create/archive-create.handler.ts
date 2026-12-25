import { createRouter } from "#app/infrastructure/http/router.js";
import { publishWorkflow } from "#app/workflow/index.js";

import { route } from "./archive-create.route.js";
import { ARCHIVE_CREATE } from "./archive-create.workflow-input.js";
import { WORKFLOW_TYPE } from "./workflow/archive-create.machine.js";

export const archiveCreateRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ARCHIVE_CREATE,
        payload,
    });

    return c.json({ workflowId }, 202);
});
