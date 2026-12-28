import { expect, test } from "vitest";

import { readCover } from "#app/modules/archive/archive-cover/archive-cover.cypher.js";
import { archiveCoverTask } from "#app/modules/graph/graph-sync/archive-cover/archive-cover.task.js";

test("cover reads only follow stored targets and their file versions", () => {
    expect(readCover).toContain(":COVER");
    expect(readCover).not.toMatch(/CONTAINS\*|:Archive\s*\)|CREATE|MERGE|SET /);
});
test("validates graph intents without changing cover order", async () => {
    const archiveId = "10000000-0000-4000-8000-000000000000";
    const a = "20000000-0000-4000-8000-000000000000";
    const b = "30000000-0000-4000-8000-000000000000";
    const submit = (orderedContainerIdList: string[]) =>
        archiveCoverTask.execute({ archiveId, orderedContainerIdList });
    await expect(submit([a, a])).rejects.toThrow();
    await expect(submit([b, a])).resolves.toMatchObject({
        taskType: "ARCHIVE_COVER",
        payload: { archiveId, orderedContainerIdList: [b, a] },
    });
    await expect(submit([])).resolves.toMatchObject({
        payload: { orderedContainerIdList: [] },
    });
});
