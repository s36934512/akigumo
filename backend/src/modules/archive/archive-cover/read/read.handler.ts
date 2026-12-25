import { createRouter } from "#app/infrastructure/http/router.js";

import { getArchiveCover } from "../archive-cover.service.js";
import { readRoute } from "./read.route.js";

export const archiveCoverReadRouter = createRouter().openapi(
    readRoute,
    async (c) => {
        const { archiveId, includeCandidates } = c.req.valid("json");

        return c.json(await getArchiveCover(archiveId, includeCandidates), 200);
    },
);
