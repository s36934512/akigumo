import { createRoute, z } from "@hono/zod-openapi";

import { createRouter } from "#app/infrastructure/http/router.js";
import {
    createUploadBatch,
    createUploadTransfer,
    endUploadTransfer,
} from "./upload.service.js";

const tags = ["Upload"];

const batchBody = z.strictObject({
    sessionId: z.uuid(),
    itemIdList: z.array(z.uuid().toLowerCase()).min(1),
});

const batchResponse = z.object({
    id: z.uuid(),
    itemList: z.array(
        z.object({
            id: z.uuid(),
            itemId: z.uuid(),
        }),
    ),
});

const errorResponseMap = {
    404: { description: "找不到指定資源" },
    409: { description: "資源狀態衝突" },
};

const createBatchRoute = createRoute({
    method: "post",
    path: "/upload/batches",
    tags,
    summary: "建立上傳批次",
    request: {
        body: {
            required: true,
            content: {
                "application/json": {
                    schema: batchBody,
                },
            },
        },
    },
    responses: {
        201: {
            description: "上傳批次與批次項目",
            content: {
                "application/json": {
                    schema: batchResponse,
                },
            },
        },
        ...errorResponseMap,
    },
});

const createTransferRoute = createRoute({
    method: "post",
    path: "/upload/batch-items/{batchItemId}/transfers",
    tags,
    summary: "為批次檔案建立傳輸",
    request: {
        params: z.object({
            batchItemId: z.uuid(),
        }),
    },
    responses: {
        201: {
            description: "傳輸識別碼",
            content: {
                "application/json": {
                    schema: z.object({
                        id: z.uuid(),
                    }),
                },
            },
        },
        ...errorResponseMap,
    },
});

const cancelTransferRoute = createRoute({
    method: "post",
    path: "/upload/transfers/{transferId}/cancel",
    tags,
    summary: "取消未完成的傳輸",
    request: {
        params: z.object({
            transferId: z.uuid(),
        }),
    },
    responses: {
        204: {
            description: "已取消傳輸",
        },
        ...errorResponseMap,
    },
});

export const uploadRouter = createRouter()
    .openapi(createBatchRoute, async (c) => {
        const { sessionId, itemIdList } = c.req.valid("json");

        return c.json(await createUploadBatch(sessionId, itemIdList), 201);
    })

    .openapi(createTransferRoute, async (c) => {
        const { batchItemId } = c.req.valid("param");

        return c.json(await createUploadTransfer(batchItemId), 201);
    })

    .openapi(cancelTransferRoute, async (c) => {
        const { transferId } = c.req.valid("param");

        await endUploadTransfer(transferId, "CANCELLED");
        return c.body(null, 204);
    });
