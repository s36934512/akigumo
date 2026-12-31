import type { HttpBindings } from "@hono/node-server";
import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono, z } from "@hono/zod-openapi";
import { logger } from "hono/logger";

import { registerModules } from "./app/register-modules.js";
import { sseHandler } from "./infrastructure/sse/index.js";
import type { TusTransport } from "./infrastructure/tus/tus-server.js";
import { tusPath } from "./modules/upload/index.js";

export function createApp(transport: TusTransport) {
    const app = new OpenAPIHono<{ Bindings: HttpBindings }>().basePath(
        "/api/v1",
    );

    app.use("*", logger());
    app.get("/ui", swaggerUI({ url: "/api/v1/doc" }));
    app.doc("/doc", {
        openapi: "3.1.0",
        info: { title: "My API", version: "1.0.0" },
    });

    // Keep the tus request stream intact. Only describe it in the OpenAPI registry.
    app.openAPIRegistry.registerPath({
        method: "post",
        path: tusPath,
        tags: ["Upload"],
        summary: "建立 tus 傳輸",
        request: {
            headers: z.object({
                "Tus-Resumable": z.string(),
                "Upload-Length": z.string(),
                "Upload-Metadata": z
                    .string()
                    .describe("transferId 與 batchItemId"),
            }),
        },
        responses: { 201: { description: "傳輸已綁定" } },
    });

    for (const method of ["head", "patch"] as const) {
        app.openAPIRegistry.registerPath({
            method,
            path: `${tusPath}/{tusId}`,
            tags: ["Upload"],
            summary: method === "head" ? "查詢 tus 傳輸位置" : "續傳 tus 檔案",
            request: { params: z.object({ tusId: z.uuidv4() }) },
            responses: { "2XX": { description: "回傳目前傳輸位置" } },
        });
    }

    app.all(tusPath, (c) => transport.handleWeb(c.req.raw));
    app.all(`${tusPath}/:tusId`, (c) =>
        transport.handleWeb(c.req.raw, c.req.param("tusId")),
    );

    app.route("/", sseHandler);

    registerModules(app);

    return app;
}
