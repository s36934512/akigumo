import { HTTPException } from "hono/http-exception";

import { createRouter } from "#app/infrastructure/http/router.js";

import { mapItemToResponse } from "../item/upload-item.service.js";
import { receiveItemRoute } from "./upload-receive.route.js";
import { receiveUploadItem } from "./upload-receive.service.js";

export function createReceiveRouter(lifecycle: {
    enqueueAnalysis: Parameters<typeof receiveUploadItem>[3];
}) {
    return createRouter().openapi(receiveItemRoute, async (c) => {
        if (
            c.req.header("content-type")?.split(";")[0].trim().toLowerCase() !==
            "application/octet-stream"
        ) {
            throw new HTTPException(415, {
                message: "請使用 application/octet-stream",
            });
        }
        const { sessionId, itemId } = c.req.valid("param");
        const item = await receiveUploadItem(
            sessionId,
            itemId,
            c.req.raw,
            lifecycle.enqueueAnalysis,
        );
        return c.json(mapItemToResponse(item), 200);
    });
}
