import { createRouter } from "#app/infrastructure/http/router.js";

import { publishWorkflow } from "#app/workflow/index.js";

import { ARCHIVE_RESTORE } from "../core/processor/restore.js";
import { WORKFLOW_TYPE } from "../machine/machine.js";
import { route } from "./route.js";

export const archiveRestoreRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ARCHIVE_RESTORE,
        payload,
    });

    return c.json({ workflowId }, 202);
});
