import { createRouter } from "#app/infrastructure/http/router.js";
import { route } from "./archive-cover.route.js";
import { getArchiveCover } from "./archive-cover.service.js";
import { HTTPException } from "hono/http-exception";
import { createSyncIntentOutbox } from "../../graph/graph-sync/graph-sync.processor.js";
import { publishWorkflow } from "#app/workflow/index.js";
import { WORKFLOW_TYPE } from "./workflow/archive-cover.machine.js";
import { updateRoute } from "./archive-cover.route.js";
import { getArchiveCoverCandidates } from "./archive-cover.service.js";

export const archiveCoverReadRouter = createRouter().openapi(
    route,
    async (c) => {
        const { archiveId, includeCandidates } = c.req.valid("json");

        const result = await getArchiveCover(archiveId, includeCandidates);

        return c.json(result, 200);
    },
);

export const archiveCoverUpdateRouter = createRouter().openapi(
    updateRoute,
    async (c) => {
        const input = c.req.valid("json");
        const candidateSet = new Set(
            (await getArchiveCoverCandidates(input.archiveId)).map(
                (item) => item.containerId,
            ),
        );
        if (input.orderedContainerIdList.some((id) => !candidateSet.has(id)))
            throw new HTTPException(400, { message: "INVALID_COVER" });
        const workflowId = await publishWorkflow({
            workflowType: WORKFLOW_TYPE,
            ...createSyncIntentOutbox("archive-cover", input),
        });
        return c.json({ workflowId }, 202);
    },
);
