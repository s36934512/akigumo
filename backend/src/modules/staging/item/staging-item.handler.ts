import { createRouter } from "#app/infrastructure/http/router.js";

import {
    createItemRoute,
    getItemRoute,
    listItemChildrenRoute,
    listItemsRoute,
    previewItemRoute,
    removeItemRoute,
    updateItemRoute,
} from "./staging-item.route.js";
import {
    createStagingItem,
    getStagingItem,
    getStagingItemPreview,
    listStagingItemChildren,
    listStagingItems,
    mapItemToResponse,
    removeStagingItem,
    updateStagingItem,
} from "./staging-item.service.js";

export function createItemRouter() {
    return createRouter()
        .openapi(createItemRoute, async (c) => {
            const { sessionId } = c.req.valid("param");

            const item = await createStagingItem(
                sessionId,
                c.req.valid("json"),
            );

            return c.json(mapItemToResponse(item), 201);
        })

        .openapi(listItemsRoute, async (c) => {
            const { sessionId } = c.req.valid("param");

            const itemList = await listStagingItems(sessionId);

            return c.json(itemList.map(mapItemToResponse), 200);
        })

        .openapi(getItemRoute, async (c) => {
            const { sessionId, itemId } = c.req.valid("param");

            const item = await getStagingItem(sessionId, itemId);

            return c.json(mapItemToResponse(item), 200);
        })

        .openapi(updateItemRoute, async (c) => {
            const { sessionId, itemId } = c.req.valid("param");

            const item = await updateStagingItem(
                sessionId,
                itemId,
                c.req.valid("json"),
            );

            return c.json(mapItemToResponse(item), 200);
        })

        .openapi(removeItemRoute, async (c) => {
            const { sessionId, itemId } = c.req.valid("param");

            const item = await removeStagingItem(sessionId, itemId);

            return c.json(mapItemToResponse(item), 200);
        })

        .openapi(listItemChildrenRoute, async (c) => {
            const { sessionId, itemId } = c.req.valid("param");
            const { page, pageSize } = c.req.valid("query");

            const result = await listStagingItemChildren(
                sessionId,
                itemId,
                page,
                pageSize,
            );

            return c.json(
                { ...result, itemList: result.itemList.map(mapItemToResponse) },
                200,
            );
        })

        .openapi(previewItemRoute, async (c) => {
            const { sessionId, itemId } = c.req.valid("param");

            return c.json(await getStagingItemPreview(sessionId, itemId), 200);
        });
}
