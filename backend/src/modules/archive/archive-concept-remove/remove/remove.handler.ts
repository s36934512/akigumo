import { createRouter } from "#app/infrastructure/http/router.js";

import { publishWorkflow } from "#app/workflow/index.js";

import { ARCHIVE_CONCEPT_REMOVE } from "../archive-concept-remove.workflow-input.js";
import { WORKFLOW_TYPE } from "../workflow/archive-concept-remove.machine.js";
import { route } from "./remove.route.js";

export const archiveConceptRemoveRouter = createRouter().openapi(
    route,
    async (c) => {
        const payload = c.req.valid("json");

        const workflowId = await publishWorkflow({
            workflowType: WORKFLOW_TYPE,
            operation: ARCHIVE_CONCEPT_REMOVE,
            payload: [payload],
        });

        return c.json({ workflowId }, 202);
    },
);
