import { createRouter } from "#app/infrastructure/http/router.js";
import { publishWorkflow } from "#app/workflow/index.js";

import { route } from "./archive-concept-pair.route.js";
import { ARCHIVE_CONCEPT_PAIR } from "./archive-concept-pair.workflow-input.js";
import { WORKFLOW_TYPE } from "./workflow/archive-concept-pair.machine.js";

export const archiveConceptPairRouter = createRouter().openapi(
    route,
    async (c) => {
        const payload = c.req.valid("json");

        const workflowId = await publishWorkflow({
            workflowType: WORKFLOW_TYPE,
            operation: ARCHIVE_CONCEPT_PAIR,
            payload,
        });

        return c.json({ workflowId }, 202);
    },
);
