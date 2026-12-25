import { createRouter } from "#app/infrastructure/http/router.js";

import { publishWorkflow } from "#app/workflow/index.js";

import { ONTOLOGY_REGISTRY } from "../core/index.js";
import { WORKFLOW_TYPE } from "../machine/machine.js";
import { route } from "./route.js";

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
