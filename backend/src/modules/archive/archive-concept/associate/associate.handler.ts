import { createRouter } from "#app/infrastructure/http/router.js";

import { publishArchiveConcept } from "../archive-concept.workflow-input.js";
import { WORKFLOW_TYPE } from "../workflow/archive-concept.machine.js";
import { prepareArchiveConcept } from "./associate.preparation.js";
import { route } from "./associate.route.js";

export const archiveConceptAssociateRouter = createRouter().openapi(
    route,
    async (c) => {
        const payload = c.req.valid("json");

        const { conceptList, changeList } = prepareArchiveConcept(payload);

        const workflowId = await publishArchiveConcept(
            WORKFLOW_TYPE,
            changeList,
            conceptList,
        );

        return c.json({ workflowId }, 202);
    },
);
