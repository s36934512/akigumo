import { createRouter } from "#app/infrastructure/http/router.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { createWorkflowStatusRoute } from "#app/workflow/status/route.js";
import { getWorkflowStatus } from "#app/workflow/status/service.js";
import { HTTPException } from "hono/http-exception";
const route = createWorkflowStatusRoute({
    path: "/graph/workflow/{workflowId}",
    summary: "查詢圖操作",
    statusDescription: "操作狀態",
    notFoundDescription: "找不到操作",
});
export const statusRouter = createRouter().openapi(route, async (c) => {
    const { workflowId } = c.req.valid("param");
    const state = await prisma.workflowState.findUnique({
        where: { id: workflowId },
        select: { workflowType: true },
    });
    if (!state) throw new HTTPException(404);
    const status = await getWorkflowStatus({
        workflowId,
        workflowType: state.workflowType,
    });
    if (!status) throw new HTTPException(404);
    return c.json({ status }, 200);
});
