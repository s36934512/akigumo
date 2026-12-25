import { createRoute, z } from "@hono/zod-openapi";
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

export const readRoute = createRoute({
    method: "get",
    path,
    summary: "取得直接及間接等價概念",
    request: { query: z.object({ conceptId: z.uuid() }) },
    responses: {
        200: {
            description: "等價集合",
            content: {
                "application/json": {
                    schema: z.object({
                        conceptId: z.uuid(),
                        groupId: z.uuid().nullable(),
                        memberList: z.array(
                            z.object({
                                id: z.uuid(),
                                name: z.string(),
                                direct: z.boolean(),
                            }),
                        ),
                    }),
                },
            },
        },
    },
});
