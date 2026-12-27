import { createRoute } from "@hono/zod-openapi";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";
import { EquivalenceSchema } from "../../schema/equivalence.js";

const path = "/ontology/equivalence";

export const updateRoute = createRoute({
    method: "post",
    path,
    summary: "新增或解除直接等價關係",
    request: {
        body: {
            required: true,
            content: {
                "application/json": { schema: EquivalenceSchema },
            },
        },
    },
    responses: {
        202: {
            description: "已接受",
            content: {
                "application/json": { schema: WorkflowResponseSchema },
            },
        },
    },
});
