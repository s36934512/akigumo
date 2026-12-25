import { createRouter } from "#app/infrastructure/http/router.js";

import { publishWorkflow } from "#app/workflow/index.js";

import { ARCHIVE_RESTORE } from "./archive-restore.workflow-input.js";
import { WORKFLOW_TYPE } from "./workflow/archive-restore.machine.js";
import { route } from "./archive-restore.route.js";

export const archiveRestoreRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ARCHIVE_RESTORE,
        payload,
    });

    return c.json({ workflowId }, 202);
});
