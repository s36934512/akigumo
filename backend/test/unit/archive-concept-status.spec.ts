import { randomUUID } from "node:crypto";
import { expect, test, vi } from "vitest";

import { createRouter } from "#app/infrastructure/http/router.js";
import { capability } from "#app/modules/archive/archive-concept/index.js";
import { getWorkflowStatus } from "#app/workflow/status/service.js";

vi.mock("#app/workflow/status/service.js", () => ({
    getWorkflowStatus: vi.fn(),
}));

test("archive concept registers batch status with workflow validation", async () => {
    const app = createRouter();
    for (const router of capability.routes) app.route("/", router);

    const path = "/archive/concept/batch";
    expect((await app.request(`${path}/invalid`)).status).toBe(400);
    expect(getWorkflowStatus).not.toHaveBeenCalled();

    const workflowId = randomUUID();
    vi.mocked(getWorkflowStatus).mockResolvedValueOnce("SUCCESS");
    const response = await app.request(`${path}/${workflowId}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "SUCCESS" });
    expect(getWorkflowStatus).toHaveBeenCalledWith({
        workflowId,
        workflowType: "ARCHIVE_CONCEPT_FLOW_V1",
    });
});
