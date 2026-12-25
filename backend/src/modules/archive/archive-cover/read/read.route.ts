import { createRoute, z } from "@hono/zod-openapi";

import { image } from "./read.schema.js";

export const readRoute = createRoute({
    method: "post",
    path: "/archive/cover",
    summary: "取得封面組及可選圖片",
    request: {
        body: {
            required: true,
            content: {
                "application/json": {
                    schema: z.object({
                        archiveId: z.uuid(),
                        includeCandidates: z.boolean().optional(),
                    }),
                },
            },
        },
    },
    responses: {
        200: {
            description: "封面組",
            content: {
                "application/json": {
                    schema: z.object({
                        coverList: image.array(),
                        custom: z.boolean(),
                        candidateList: image.array().optional(),
                    }),
                },
            },
        },
    },
});
