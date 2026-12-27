import { createRouter } from "#app/infrastructure/http/router.js";

import { publishWorkflow } from "#app/workflow/index.js";

import { ONTOLOGY_PAIR } from "./ontology-pair.workflow-input.js";
import { WORKFLOW_TYPE } from "./workflow/ontology-pair.machine.js";
import { route } from "./ontology-pair.route.js";

export const ontologyPairRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ONTOLOGY_PAIR,
        payload,
    });

    return c.json({ workflowId }, 202);
});
