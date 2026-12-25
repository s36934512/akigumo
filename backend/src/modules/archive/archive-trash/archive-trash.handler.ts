import { createRouter } from "#app/infrastructure/http/router.js";

import { assertNever } from "#app/utils/assert-never.js";

import { getTrashChildren, getTrashRootList } from "./archive-trash.service.js";
import { route } from "./archive-trash.route.js";
import { QueryArchiveTrashTypeSchema } from "./archive-trash.schema.js";

export const archiveTrashRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    switch (payload.type) {
        case QueryArchiveTrashTypeSchema.enum.TRASH: {
            const result = await getTrashRootList(payload);
            return c.json(result, 200);
        }

        case QueryArchiveTrashTypeSchema.enum.TRASH_CHILDREN: {
            const result = await getTrashChildren(payload);
            return c.json(result, 200);
        }

        default:
            assertNever(`Unexpected value: ${payload}`);
    }
});
