import { createRouter } from "#app/infrastructure/http/router.js";
import { publishWorkflow } from "#app/workflow/index.js";

import { ARCHIVE_CONCEPT } from "../archive-concept.workflow-input.js";
import { WORKFLOW_TYPE } from "../workflow/archive-concept.machine.js";
import { route } from "./associate.route.js";

export const archiveConceptAssociateRouter = createRouter().openapi(
    route,
    async (c) => {
        const payload = c.req.valid("json");

        const workflowId = await publishWorkflow({
            workflowType: WORKFLOW_TYPE,
            operation: ARCHIVE_CONCEPT,
            payload,
        });

        return c.json({ workflowId }, 202);
    },
);
