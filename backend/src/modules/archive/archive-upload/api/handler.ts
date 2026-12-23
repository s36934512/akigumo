import type { HttpBindings } from "@hono/node-server";
import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { PlanRequest, PlanResponse } from "../core/plan/schema.js";
import { handlePlanCommand } from "../core/plan/service.js";
import { createPlan } from "../core/plan/store.js";
import { route } from "./route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();
export const handleArchiveIntent = app
    .openapi(route, async (c) =>
        c.json(await createPlan(c.req.valid("json")), 200),
    )
    .openapi(
        createRoute({
            method: "post",
            path: "/archive/upload-plan",
            summary: "讀取、確認、重試或取消上傳計畫",
            request: {
                body: {
                    required: true,
                    content: { "application/json": { schema: PlanRequest } },
                },
            },
            responses: {
                200: {
                    description: "上傳計畫",
                    content: { "application/json": { schema: PlanResponse } },
                },
                400: { description: "無效調整" },
                404: { description: "無此計畫" },
                409: { description: "計畫狀態已變更" },
            },
        }),
        async (c) => c.json(await handlePlanCommand(c.req.valid("json")), 200),
    );
