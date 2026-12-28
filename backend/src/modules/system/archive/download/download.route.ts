import { createRoute } from "@hono/zod-openapi";

import {
    binaryResponseSchema,
    fileIdParamSchema,
    notFoundResponseSchema,
    partialBinaryResponseSchema,
    rangeNotSatisfiableResponseSchema,
} from "../shared/file.schema.js";

export const downloadRoute = createRoute({
    method: "get",
    path: "/download/{fileId}",
    summary: "下載原始檔案",
    description:
        "以 fileId 從磁碟讀取原始檔案，並以 attachment 方式回傳，使用原始檔名作為下載檔名，並支援 HTTP Range 與下載續傳。",
    request: {
        params: fileIdParamSchema,
    },
    responses: {
        200: binaryResponseSchema,
        206: partialBinaryResponseSchema,
        404: notFoundResponseSchema,
        416: rangeNotSatisfiableResponseSchema,
    },
});
