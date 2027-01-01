import { createRouter } from "#app/infrastructure/http/router.js";

import { route } from "./archive-cover.route.js";
import { getArchiveCover } from "./archive-cover.service.js";

export const archiveCoverReadRouter = createRouter().openapi(
    route,
    async (c) => {
        const { archiveId, includeCandidates } = c.req.valid("json");

        const result = await getArchiveCover(archiveId, includeCandidates);

        return c.json(result, 200);
    },
);
