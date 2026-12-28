import { createRoute } from "@hono/zod-openapi";

import {
    binaryResponseSchema,
    fileIdParamSchema,
    notFoundResponseSchema,
    partialBinaryResponseSchema,
    rangeNotSatisfiableResponseSchema,
} from "../shared/file.schema.js";

export const rawRoute = createRoute({
    method: "get",
    path: "/raw/{fileId}",
    summary: "讀取檔案原始內容",
    description:
        "以 fileId 從磁碟讀取原始檔案，回傳 binary content 與正確的 Content-Type。" +
        '圖片類型可直接作為 <img src="..."> 使用，並支援 HTTP Range。',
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
