import type { HttpBindings } from "@hono/node-server";
import type { RouteConfig, RouteHandler } from "@hono/zod-openapi";

export type AppEnv = {
    Bindings: HttpBindings;
};

export type AppRouteHandler<R extends RouteConfig> = RouteHandler<R, AppEnv>;
