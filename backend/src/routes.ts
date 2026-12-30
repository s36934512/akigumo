import type { HttpBindings } from "@hono/node-server";
import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono } from "@hono/zod-openapi";
import { logger } from "hono/logger";

import { registerModules } from "./app/register-modules.js";
import { sseHandler } from "./infrastructure/sse/index.js";
import type { TusTransport } from "./infrastructure/tus/tus-server.js";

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

    app.all("/tus/uploads", (c) => transport.handleWeb(c.req.raw));
    app.all("/tus/uploads/:transferId", (c) =>
        transport.handleWeb(c.req.raw, c.req.param("transferId")),
    );

    app.route("/", sseHandler);

    registerModules(app);

    return app;
}
