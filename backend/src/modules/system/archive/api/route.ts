import { createRoute, z } from "@hono/zod-openapi";

export const rawRoute = createRoute({
    method: "get",
    path: "/raw/{fileId}",
    summary: "讀取檔案原始內容",
    description:
        "以 fileId 從磁碟讀取原始檔案，回傳 binary content 與正確的 Content-Type。" +
        '圖片類型可直接作為 <img src="..."> 使用。',
    request: {
        params: z.object({
            fileId: z.uuid().openapi({ description: "檔案 UUID" }),
        }),
    },
    responses: {
        200: {
            content: {
                "application/octet-stream": {
                    schema: z.any(),
                },
            },
            description: "Binary file content",
        },
        404: {
            content: {
                "application/json": {
                    schema: z.object({ error: z.string() }),
                },
            },
            description: "File not found or not accessible",
        },
    },
});

export const downloadRoute = createRoute({
    method: "get",
    path: "/download/{fileId}",
    summary: "下載原始檔案",
    description:
        "以 fileId 從磁碟讀取原始檔案，並以 attachment 方式回傳，使用原始檔名作為下載檔名。",
    request: {
        params: z.object({
            fileId: z.uuid().openapi({ description: "檔案 UUID" }),
        }),
    },
    responses: {
        200: {
            content: {
                "application/octet-stream": {
                    schema: z.any(),
                },
            },
            description: "Binary file content",
        },
        404: {
            content: {
                "application/json": {
                    schema: z.object({ error: z.string() }),
                },
            },
            description: "File not found or not accessible",
        },
    },
});
