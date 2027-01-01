import { createRoute, z } from "@hono/zod-openapi";

import {
    binaryResponseSchema,
    fileIdParamSchema,
    fileRangeRequestHeadersSchema,
    notFoundResponseSchema,
    partialBinaryResponseSchema,
    rangeNotSatisfiableResponseSchema,
} from "../shared/file.schema.js";

const rawResponseHeaders = z.object({
    "Cache-Control": z.literal("private, no-cache"),
    "X-Content-Type-Options": z.literal("nosniff"),
    "Content-Security-Policy": z.literal("default-src 'none'; sandbox"),
});

export const rawRoute = createRoute({
    method: "get",
    path: "/raw/{fileId}",
    summary: "讀取指定檔案內容",
    description:
        "讀取指定 File 的實體檔案內容，依據檔案 MIME Type 回傳，" +
        "支援單一 HTTP Byte Range 與 HTTP-date If-Range 驗證。",
    request: {
        params: fileIdParamSchema,
        headers: fileRangeRequestHeadersSchema,
    },
    responses: {
        200: {
            ...binaryResponseSchema,
            headers: binaryResponseSchema.headers.extend(
                rawResponseHeaders.shape,
            ),
        },
        206: {
            ...partialBinaryResponseSchema,
            headers: partialBinaryResponseSchema.headers.extend(
                rawResponseHeaders.shape,
            ),
        },
        404: notFoundResponseSchema,
        416: {
            ...rangeNotSatisfiableResponseSchema,
            headers: rangeNotSatisfiableResponseSchema.headers.extend(
                rawResponseHeaders.shape,
            ),
        },
    },
});
