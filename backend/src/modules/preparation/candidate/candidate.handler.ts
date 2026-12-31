import { createRouter } from "#app/infrastructure/http/router.js";

import {
    listBatchCandidatesRoute,
    listItemCandidatesRoute,
} from "./candidate.route.js";
import { listFileCandidates } from "./candidate.service.js";

export const candidateRouter = createRouter()
    .openapi(listItemCandidatesRoute, async (c) => {
        const { sessionId, itemId } = c.req.valid("param");

        return c.json(await listFileCandidates(sessionId, [itemId]), 200);
    })

    .openapi(listBatchCandidatesRoute, async (c) => {
        const { sessionId } = c.req.valid("param");
        const { stagingItemIdList } = c.req.valid("json");

        return c.json(
            await listFileCandidates(sessionId, stagingItemIdList),
            200,
        );
    });
