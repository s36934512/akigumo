import { createRouter } from "#app/infrastructure/http/router.js";

import {
    createItemRoute,
    listItemChildrenRoute,
    listItemsRoute,
    previewItemRoute,
    removeItemRoute,
} from "./upload-item.route.js";
import {
    createUploadItem,
    getUploadItemPreview,
    listUploadItemChildren,
    listUploadItems,
    mapItemToResponse,
    removeUploadItem,
} from "./upload-item.service.js";

export function createItemRouter(lifecycle: {
    isProtected: Parameters<typeof removeUploadItem>[2];
}) {
    return createRouter()
        .openapi(createItemRoute, async (c) => {
            const { sessionId } = c.req.valid("param");
            const item = await createUploadItem(sessionId, c.req.valid("json"));
            return c.json(mapItemToResponse(item), 201);
        })
        .openapi(listItemsRoute, async (c) => {
            const { sessionId } = c.req.valid("param");
            const itemList = await listUploadItems(sessionId);
            return c.json(itemList.map(mapItemToResponse), 200);
        })
        .openapi(removeItemRoute, async (c) => {
            const { sessionId, itemId } = c.req.valid("param");
            const item = await removeUploadItem(sessionId, itemId, lifecycle.isProtected);
            return c.json(mapItemToResponse(item), 200);
        })
        .openapi(listItemChildrenRoute, async (c) => {
            const { sessionId, itemId } = c.req.valid("param");
            const { page, pageSize } = c.req.valid("query");
            const result = await listUploadItemChildren(sessionId, itemId, page, pageSize);
            return c.json({ ...result, itemList: result.itemList.map(mapItemToResponse) }, 200);
        })
        .openapi(previewItemRoute, async (c) => {
            const { sessionId, itemId } = c.req.valid("param");
            return c.json(await getUploadItemPreview(sessionId, itemId), 200);
        });
}
