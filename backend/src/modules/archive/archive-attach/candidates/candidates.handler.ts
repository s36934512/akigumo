import type { HttpBindings } from "@hono/node-server";
import type { RouteHandler } from "@hono/zod-openapi";

import type { candidateRoute } from "./candidates.route.js";
import { getAttachCandidateList } from "./candidates.service.js";

export const handleAttachCandidates: RouteHandler<
    typeof candidateRoute,
    { Bindings: HttpBindings }
> = async (c) => c.json(await getAttachCandidateList(c.req.valid("json")), 200);
