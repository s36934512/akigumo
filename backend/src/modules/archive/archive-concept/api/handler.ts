import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";
import { HTTPException } from "hono/http-exception";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { publishWorkflow } from "#app/workflow/index.js";

import { ARCHIVE_CONCEPT } from "../core/processor/archive-concept.js";
import { WORKFLOW_TYPE } from "../machine/machine.js";
import { batchRoute, route, statusRoute } from "./route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleArchiveConcept = app.openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ARCHIVE_CONCEPT,
        payload,
    });

    return c.json({ workflowId }, 202);
});

app.openapi(batchRoute, async (c) => {
    const { changeList } = c.req.valid("json");
    const archiveIdList = changeList.map((item) => item.archiveId);
    const conceptIdSet = new Set(
        changeList.flatMap((item) => [...item.addConceptIdList, ...item.removeConceptIdList]),
    );
    const [archiveCount, conceptCount] = await Promise.all([
        prisma.archive.count({ where: { id: { in: archiveIdList }, deletedAt: null } }),
        prisma.concept.count({ where: { id: { in: [...conceptIdSet] }, deletedAt: null } }),
    ]);
    if (archiveCount !== archiveIdList.length || conceptCount !== conceptIdSet.size) {
        throw new HTTPException(404);
    }
    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ARCHIVE_CONCEPT,
        payload: {
            changeList: changeList.map((item) => ({
                archiveId: item.archiveId,
                addConceptIdList: [...new Set(item.addConceptIdList)],
                removeConceptIdList: [...new Set(item.removeConceptIdList)],
            })),
        },
    });
    return c.json({ workflowId }, 202);
});

app.openapi(statusRoute, async (c) => {
    const { workflowId } = c.req.valid("param");
    const state = await prisma.workflowState.findUnique({
        where: { id: workflowId, workflowType: WORKFLOW_TYPE },
        select: { status: true, lastError: true },
    });
    if (!state) throw new HTTPException(404);
    const status =
        state.status === "SUCCESS"
            ? "SUCCESS"
            : state.status === "FAILED" || state.lastError
              ? "FAILED"
              : "PENDING";
    return c.json({ status }, 200);
});
