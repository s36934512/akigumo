import { createRouter } from "#app/infrastructure/http/router.js";

import { publishWorkflow } from "#app/workflow/index.js";

import { ONTOLOGY_ASSOCIATION } from "../core/processor/association.js";
import { WORKFLOW_TYPE } from "../machine/machine.js";
import { route } from "./route.js";

export const ontologyAssociationRouter = createRouter().openapi(
    route,
    async (c) => {
        const payload = c.req.valid("json");

        const workflowId = await publishWorkflow({
            workflowType: WORKFLOW_TYPE,
            operation: ONTOLOGY_ASSOCIATION,
            payload,
        });

        return c.json({ workflowId }, 202);
    },
);
