import { createRoute } from "@hono/zod-openapi";
import { RequestSchema, ResponseSchema } from "./archive-cover.schema.js";
import { ArchiveCoverInputSchema } from "../../graph/graph-sync/archive-cover/archive-cover.task.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const route = createRoute({
    method: "post",
    path: "/archive/cover",
    tags: ["Archive"],
    summary: "取得 Archive 封面清單",
    description:
        "取得指定 Archive 目前有效的封面清單，並可選擇回傳所有符合封面條件的後代 FileContainer。",
    request: {
        body: {
            required: true,
            content: {
                "application/json": { schema: RequestSchema },
            },
        },
    },
    responses: {
        200: {
            description: "成功取得封面清單",
            content: {
                "application/json": { schema: ResponseSchema },
            },
        },
        400: { description: "請求格式錯誤" },
        404: { description: "找不到指定的 Archive" },
    },
});

export const updateRoute = createRoute({
    method: "post",
    path: "/archive/cover/update",
    tags: ["Archive"],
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
            description: "更新封面",
            content: { "application/json": { schema: WorkflowResponseSchema } },
        },
    },
});
