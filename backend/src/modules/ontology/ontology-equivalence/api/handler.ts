import { createRouter } from "#app/infrastructure/http/router.js";
import { publishWorkflow } from "#app/workflow/index.js";
import { ONTOLOGY_EQUIVALENCE } from "../core/processor.js";
import { getEquivalence } from "../core/service.js";
import { WORKFLOW_TYPE } from "../machine/machine.js";
import { readRoute, updateRoute } from "./route.js";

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

export const ontologyEquivalenceReadRouter = createRouter().openapi(
    readRoute,
    async (c) =>
        c.json(await getEquivalence(c.req.valid("query").conceptId), 200),
);
