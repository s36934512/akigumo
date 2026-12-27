import { createRouter } from "#app/infrastructure/http/router.js";

import { publishWorkflow } from "#app/workflow/index.js";

import { ONTOLOGY_DELETE } from "./ontology-delete.workflow-input.js";
import { WORKFLOW_TYPE } from "./workflow/ontology-delete.machine.js";
import { route } from "./ontology-delete.route.js";

export const ontologyDeleteRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ONTOLOGY_DELETE,
        payload,
    });

    return c.json({ workflowId }, 202);
});
