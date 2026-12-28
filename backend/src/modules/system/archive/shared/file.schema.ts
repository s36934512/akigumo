import { z } from "@hono/zod-openapi";

export const fileIdParamSchema = z.object({
    fileId: z.uuid().openapi({
        description: "檔案 UUID",
    }),
});

export const binaryResponseSchema = {
    content: {
        "application/octet-stream": {
            schema: z.any(),
        },
    },
    description: "Binary file content",
};

export const partialBinaryResponseSchema = {
    content: {
        "application/octet-stream": {
            schema: z.any(),
        },
    },
    headers: z.object({
        "Content-Range": z.string(),
        "Accept-Ranges": z.string(),
        "Content-Length": z.string(),
    }),
    description: "Partial file content",
};

export const notFoundResponseSchema = {
    content: {
        "application/json": {
            schema: z.object({
                error: z.string(),
            }),
        },
    },
    description: "File not found or not accessible",
};

export const rangeNotSatisfiableResponseSchema = {
    description: "Range not satisfiable",
    headers: z.object({
        "Content-Range": z.string(),
    }),
};
