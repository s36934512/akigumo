import { HTTPException } from "hono/http-exception";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { createRouter } from "#app/infrastructure/http/router.js";
import { uniqueArray } from "#app/utils/array.js";
import { publishWorkflow } from "#app/workflow/index.js";
import { createWorkflowStatusHandler } from "#app/workflow/status/handler.js";

import { ARCHIVE_CONCEPT } from "../archive-concept.workflow-input.js";
import { WORKFLOW_TYPE } from "../workflow/archive-concept.machine.js";
import { batchRoute, statusRoute } from "./batch.route.js";

export const archiveConceptBatchRouter = createRouter().openapi(
    batchRoute,
    async (c) => {
        const { changeList } = c.req.valid("json");

        const archiveIdList = changeList.map((item) => item.archiveId);
        const conceptIdSet = new Set(
            changeList.flatMap((item) => [
                ...item.addConceptIdList,
                ...item.removeConceptIdList,
            ]),
        );

        const [archiveCount, conceptCount] = await Promise.all([
            prisma.archive.count({
                where: { id: { in: archiveIdList } },
            }),
            prisma.concept.count({
                where: { id: { in: [...conceptIdSet] }, deletedAt: null },
            }),
        ]);

        if (
            archiveCount !== archiveIdList.length ||
            conceptCount !== conceptIdSet.size
        ) {
            throw new HTTPException(404);
        }

        const workflowId = await publishWorkflow({
            workflowType: WORKFLOW_TYPE,
            operation: ARCHIVE_CONCEPT,
            payload: {
                changeList: changeList.map((item) => ({
                    archiveId: item.archiveId,
                    addConceptIdList: uniqueArray(item.addConceptIdList),
                    removeConceptIdList: uniqueArray(item.removeConceptIdList),
                })),
            },
        });
        return c.json({ workflowId }, 202);
    },
);

export const archiveConceptBatchStatusRouter = createRouter().openapi(
    statusRoute,
    createWorkflowStatusHandler(WORKFLOW_TYPE),
);
