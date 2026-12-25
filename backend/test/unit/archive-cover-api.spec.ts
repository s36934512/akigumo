import { expect, test, vi } from "vitest";
import { createActor } from "xstate";

import { archiveCoverUpdateRouter } from "#app/modules/archive/archive-cover/update/update.handler.js";
import { getArchiveCover } from "#app/modules/archive/archive-cover/archive-cover.service.js";
import {
    machine,
    WORKFLOW_TYPE,
} from "#app/modules/archive/archive-cover/workflow/archive-cover.machine.js";
import { publishWorkflow } from "#app/workflow/index.js";

vi.mock("#app/workflow/index.js", () => ({ publishWorkflow: vi.fn() }));
vi.mock("#app/modules/archive/archive-cover/archive-cover.service.js", () => ({
    getArchiveCover: vi.fn(),
}));
vi.mock("#app/modules/graph/graph-sync/index.js", async () => {
    const { createSyncIntentOutbox } = await vi.importActual<
        typeof import("#app/modules/graph/graph-sync/index.js")
    >("#app/modules/graph/graph-sync/index.js");
    return { createSyncIntentOutbox };
});

test("rejects unrelated containers and queues the validated list as one graph intent", async () => {
    const archiveId = "10000000-0000-4000-8000-000000000000";
    const containerId = "20000000-0000-4000-8000-000000000000";
    const fileId = "30000000-0000-4000-8000-000000000000";
    vi.mocked(getArchiveCover).mockResolvedValue({
        custom: false,
        coverList: [],
        candidateList: [{ containerId, fileId, name: "A" }],
    });
    vi.mocked(publishWorkflow).mockResolvedValue(archiveId);
    function update(orderedContainerIdList: string[]) {
        return archiveCoverUpdateRouter.request("/archive/cover/update", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ archiveId, orderedContainerIdList }),
        });
    }
    expect((await update([fileId])).status).toBe(400);
    expect((await update([containerId, containerId])).status).toBe(400);
    expect(publishWorkflow).not.toHaveBeenCalled();
    expect((await update([containerId])).status).toBe(202);
    expect(publishWorkflow).toHaveBeenCalledExactlyOnceWith({
        workflowType: WORKFLOW_TYPE,
        operation: "GRAPH_INTENT_CREATED",
        payload: {
            taskName: "archive-cover",
            payload: { archiveId, orderedContainerIdList: [containerId] },
        },
    });
    const actor = createActor(machine).start();
    actor.send({ type: "GRAPH_INTENT_CREATED_SUCCEEDED" });
    expect(actor.getSnapshot().value).toBe("SYNCING_GRAPH");
    actor.send({ type: "GRAPH_OPERATION_RESULT_SUCCEEDED" });
    expect(actor.getSnapshot().value).toBe("SUCCESS");
});
