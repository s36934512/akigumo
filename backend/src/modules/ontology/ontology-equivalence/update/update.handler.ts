import { createRouter } from "#app/infrastructure/http/router.js";
import { publishWorkflow } from "#app/workflow/index.js";
import { ONTOLOGY_EQUIVALENCE } from "./update.workflow-input.js";
import { WORKFLOW_TYPE } from "../workflow/ontology-equivalence.machine.js";
import { updateRoute } from "./update.route.js";

export const ontologyEquivalenceUpdateRouter = createRouter().openapi(
    updateRoute,
    async (c) => {
        const workflowId = await publishWorkflow({
            workflowType: WORKFLOW_TYPE,
            operation: ONTOLOGY_EQUIVALENCE,
            payload: c.req.valid("json"),
        });
        return c.json({ workflowId }, 202);
    },
);
