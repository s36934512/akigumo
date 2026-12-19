import { createRoute, z } from "@hono/zod-openapi";

import { ArchiveCoverInputSchema } from "#app/modules/graph/graph-sync/task/archive-cover.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

import { image } from "./schema.js";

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

export const updateRoute = createRoute({
    method: "post",
    path: "/archive/cover/update",
    summary: "依序指定封面，空陣列恢復自動封面",
    request: {
        body: {
            required: true,
            content: {
                "application/json": { schema: ArchiveCoverInputSchema },
            },
        },
    },
    responses: {
        202: {
            description: "已接受更新",
            content: { "application/json": { schema: WorkflowResponseSchema } },
        },
        400: { description: "無效的封面圖片" },
    },
});
