import { randomUUID } from "node:crypto";
import { beforeEach, expect, test, vi } from "vitest";

import { archiveAttachStatusRouter } from "#app/modules/archive/archive-attach/attach/attach.handler.js";
import { getWorkflowStatus } from "#app/workflow/status/service.js";

const findUnique = vi.hoisted(() => vi.fn());
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: { workflowState: { findUnique } },
}));

const workflowId = randomUUID();
const path = `/archive/attach/${workflowId}`;

beforeEach(() => {
    findUnique.mockReset();
});

test.each([
    ["SUCCESS", null, "SUCCESS"],
    ["SUCCESS", "previous error", "SUCCESS"],
    ["FAILED", null, "FAILED"],
    ["SYNCING_GRAPH", "sync error", "FAILED"],
    ["SYNCING_GRAPH", "", "PENDING"],
    ["RUNNING", null, "PENDING"],
])("maps %s with lastError %j to %s", async (status, lastError, expected) => {
    findUnique.mockResolvedValue({ status, lastError });
    const workflowType = "TEST_FLOW";
    expect(await getWorkflowStatus({ workflowId, workflowType })).toBe(
        expected,
    );
    expect(findUnique).toHaveBeenCalledWith({
        where: { id: workflowId, workflowType },
        select: { status: true, lastError: true },
    });
});

test("attach returns only the public status for the requested workflow", async () => {
    findUnique.mockResolvedValue({
        status: "RUNNING",
        lastError: "internal error",
    });
    const response = await archiveAttachStatusRouter.request(path);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "FAILED" });
    expect(findUnique).toHaveBeenCalledWith({
        where: { id: workflowId, workflowType: "ARCHIVE_ATTACH_FLOW_V1" },
        select: { status: true, lastError: true },
    });
});

test("attach returns 404 when no workflow matches both filters", async () => {
    findUnique.mockResolvedValue(null);
    expect((await archiveAttachStatusRouter.request(path)).status).toBe(404);
});

test("attach rejects invalid workflow IDs before querying", async () => {
    const response = await archiveAttachStatusRouter.request(
        "/archive/attach/invalid",
    );
    expect(response.status).toBe(400);
    expect(findUnique).not.toHaveBeenCalled();
});

test("attach preserves the workflow status OpenAPI contract", () => {
    const document = archiveAttachStatusRouter.getOpenAPIDocument({
        openapi: "3.0.0",
        info: { title: "Test", version: "1" },
    });
    expect(document.paths["/archive/attach/{workflowId}"]?.get).toMatchObject({
        summary: "查詢 Archive 加入結果",
        parameters: [
            {
                name: "workflowId",
                in: "path",
                required: true,
                schema: { format: "uuid" },
            },
        ],
        responses: {
            200: {
                description: "加入工作狀態",
                content: {
                    "application/json": {
                        schema: {
                            required: ["status"],
                            properties: {
                                status: {
                                    enum: ["PENDING", "SUCCESS", "FAILED"],
                                },
                            },
                        },
                    },
                },
            },
            404: { description: "找不到加入工作" },
        },
    });
});
