import { createRouter } from "#app/infrastructure/http/router.js";

import { publishWorkflow } from "#app/workflow/index.js";

import { ARCHIVE_CONCEPT_REMOVE } from "../core/processor/workflow-input.js";
import { WORKFLOW_TYPE } from "../machine/machine.js";
import { batchRoute } from "./batch-route.js";
import { route } from "./route.js";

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

export const archiveConceptRemoveBatchRouter = createRouter().openapi(
    batchRoute,
    async (c) => {
        const payload = c.req.valid("json");

        const workflowId = await publishWorkflow({
            workflowType: WORKFLOW_TYPE,
            operation: ARCHIVE_CONCEPT_REMOVE,
            payload,
        });

        return c.json({ workflowId }, 202);
    },
);
