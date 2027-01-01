import { createRoute, z } from "@hono/zod-openapi";

import {
    binaryResponseSchema,
    fileIdParamSchema,
    fileRangeRequestHeadersSchema,
    notFoundResponseSchema,
    partialBinaryResponseSchema,
    rangeNotSatisfiableResponseSchema,
} from "../shared/file.schema.js";

const downloadResponseHeaders = z.object({
    "Cache-Control": z.literal("private, no-store"),
    "X-Content-Type-Options": z.literal("nosniff"),
    "Content-Security-Policy": z.literal("default-src 'none'; sandbox"),
});

const attachmentResponseHeaders = downloadResponseHeaders.extend({
    "Content-Disposition": z.string(),
});

export const downloadRoute = createRoute({
    method: "get",
    path: "/download/{fileId}",
    summary: "下載指定檔案",
    description:
        "下載指定 File 的實體檔案內容，以 attachment 方式回傳，" +
        "優先使用原始檔名作為下載檔名，" +
        "並支援單一 HTTP Byte Range 與 HTTP-date If-Range 驗證。",
    request: {
        params: fileIdParamSchema,
        headers: fileRangeRequestHeadersSchema,
    },
    responses: {
        200: {
            ...binaryResponseSchema,
            headers: binaryResponseSchema.headers.extend(
                attachmentResponseHeaders.shape,
            ),
        },
        206: {
            ...partialBinaryResponseSchema,
            headers: partialBinaryResponseSchema.headers.extend(
                attachmentResponseHeaders.shape,
            ),
        },
        404: notFoundResponseSchema,
        416: {
            ...rangeNotSatisfiableResponseSchema,
            headers: rangeNotSatisfiableResponseSchema.headers.extend(
                downloadResponseHeaders.shape,
            ),
        },
    },
});
