import { createRoute, z } from "@hono/zod-openapi";

const path = "/ontology/equivalence";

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
