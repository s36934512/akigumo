import { createRouter } from "#app/infrastructure/http/router.js";

import { route } from "./archive-parents.route.js";
import { getArchiveParentList } from "./archive-parents.service.js";

export const archiveParentsRouter = createRouter().openapi(route, async (c) => {
    const { archiveId } = c.req.valid("json");

    const parentList = await getArchiveParentList(archiveId);

    return c.json({ parentList }, 200);
});
