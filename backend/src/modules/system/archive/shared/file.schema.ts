import { z } from "@hono/zod-openapi";

export const fileIdParamSchema = z.object({
    fileId: z.uuid().openapi({
        description: "檔案 UUID",
    }),
});

export const fileRangeRequestHeadersSchema = z.object({
    range: z.string().optional().openapi({
        description: "HTTP Byte Range",
        example: "bytes=0-1023",
    }),
    "if-range": z.string().optional().openapi({
        description: "HTTP-date validator",
        example: "Fri, 01 Jan 2027 00:00:00 GMT",
    }),
});

const binaryContent = {
    "application/octet-stream": {
        schema: z.string().openapi({
            type: "string",
            format: "binary",
        }),
    },
};

const rangeHeaders = z.object({
    "Accept-Ranges": z.literal("bytes"),
    "Last-Modified": z.string(),
});

const binaryHeaders = rangeHeaders.extend({
    "Content-Length": z.string(),
});

export const binaryResponseSchema = {
    description: "Binary file content",
    content: binaryContent,
    headers: binaryHeaders,
};

export const partialBinaryResponseSchema = {
    description: "Partial file content",
    content: binaryContent,
    headers: binaryHeaders.extend({
        "Content-Range": z.string(),
    }),
};

export const notFoundResponseSchema = {
    description: "File not found or not accessible",
    content: {
        "application/json": {
            schema: z.object({
                error: z.string(),
            }),
        },
    },
};

export const rangeNotSatisfiableResponseSchema = {
    description: "Range not satisfiable",
    headers: rangeHeaders.extend({
        "Content-Range": z.string(),
    }),
};
