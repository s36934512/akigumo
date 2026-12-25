import { createRouter } from "#app/infrastructure/http/router.js";

import { candidateRoute } from "./candidates.route.js";
import { getAttachCandidateList } from "./candidates.service.js";

export const archiveAttachCandidatesRouter = createRouter().openapi(
    candidateRoute,
    async (c) => {
        return c.json(await getAttachCandidateList(c.req.valid("json")), 200);
    },
);
