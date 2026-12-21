import type { HttpBindings } from "@hono/node-server";
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";
import { publishWorkflow } from "#app/workflow/index.js";
import { EquivalenceSchema } from "../../schema/equivalence.js";
import { ONTOLOGY_EQUIVALENCE } from "../core/processor.js";
import { getEquivalence } from "../core/service.js";
import { WORKFLOW_TYPE } from "../machine/machine.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();
const path = "/ontology/equivalence";
export const handler = app
    .openapi(
        createRoute({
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
        }),
        async (c) => {
            const workflowId = await publishWorkflow({
                workflowType: WORKFLOW_TYPE,
                operation: ONTOLOGY_EQUIVALENCE,
                payload: c.req.valid("json"),
            });
            return c.json({ workflowId }, 202);
        },
    )
    .openapi(
        createRoute({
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
        }),
        async (c) =>
            c.json(await getEquivalence(c.req.valid("query").conceptId), 200),
    );
