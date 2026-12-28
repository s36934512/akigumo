import { createRouter } from "#app/infrastructure/http/router.js";

import { publishWorkflow } from "#app/workflow/index.js";

import { route } from "./ontology-registry.route.js";
import { ONTOLOGY_REGISTRY } from "./ontology-registry.workflow-input.js";
import { WORKFLOW_TYPE } from "./workflow/ontology-registry.machine.js";

export const ontologyRegistryRouter = createRouter().openapi(
    route,
    async (c) => {
        const payload = c.req.valid("json");

        const workflowId = await publishWorkflow({
            workflowType: WORKFLOW_TYPE,
            operation: ONTOLOGY_REGISTRY,
            payload,
        });

        return c.json({ workflowId }, 202);
    },
);
