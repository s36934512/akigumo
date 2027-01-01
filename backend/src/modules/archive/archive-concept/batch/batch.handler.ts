import { createRouter } from "#app/infrastructure/http/router.js";
import { createWorkflowStatusHandler } from "#app/workflow/status/handler.js";

import { publishArchiveConcept } from "../archive-concept.workflow-input.js";
import { WORKFLOW_TYPE } from "../workflow/archive-concept.machine.js";
import { route, statusRoute } from "./batch.route.js";

export const archiveConceptBatchRouter = createRouter()
    .openapi(route, async (c) => {
        const { changeList } = c.req.valid("json");

        const workflowId = await publishArchiveConcept(
            WORKFLOW_TYPE,
            changeList,
            [],
        );

        return c.json({ workflowId }, 202);
    })

    .openapi(statusRoute, createWorkflowStatusHandler(WORKFLOW_TYPE));
