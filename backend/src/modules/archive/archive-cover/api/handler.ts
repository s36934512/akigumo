import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";

import { createSyncIntentOutbox } from "#app/modules/graph/graph-sync/index.js";
import { publishWorkflow } from "#app/workflow/index.js";

import { getArchiveCover } from "../core/service.js";
import { WORKFLOW_TYPE } from "../machine/machine.js";
import { readRoute, updateRoute } from "./route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleArchiveCover = app
    .openapi(readRoute, async (c) => {
        const { archiveId, includeCandidates } = c.req.valid("json");

        return c.json(await getArchiveCover(archiveId, includeCandidates), 200);
    })
    .openapi(updateRoute, async (c) => {
        const input = c.req.valid("json");

        const { candidateList } = await getArchiveCover(input.archiveId, true);

        const allowedSet = new Set(
            candidateList?.map((item) => item.containerId),
        );

        if (input.orderedContainerIdList.some((id) => !allowedSet.has(id)))
            return c.body(null, 400);

        const intent = createSyncIntentOutbox("archive-cover", input);
        const workflowId = await publishWorkflow({
            workflowType: WORKFLOW_TYPE,
            ...intent,
        });

        return c.json({ workflowId }, 202);
    });
