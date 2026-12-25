import { expect, test } from "vitest";

import { resolveCoverGroup } from "#app/modules/archive/archive-cover/archive-cover.service.js";
import { archiveCoverTask } from "#app/modules/graph/graph-sync/task/archive-cover.js";

function node(id: string, childList: string[], customList: string[] = []) {
    return {
        id,
        name: id,
        childList,
        customList,
        container: false,
        fileList: [] as string[],
    };
}
function image(id: string) {
    return {
        ...node(id, []),
        container: true,
        fileList: [`${id}-display`, `${id}-source`],
    };
}
test("uses the first valid child group in placement order, ignoring cycles and unreachable custom targets", () => {
    const root = node("root", ["empty", "child", "a"]);
    const child = node("child", ["root", "b", "c"], ["c", "b"]);
    const nodeMap = new Map(
        [
            root,
            child,
            node("empty", []),
            image("a"),
            image("b"),
            image("c"),
            image("removed"),
        ].map((item) => [item.id, item]),
    );
    const validSet = new Set([
        "a-display",
        "b-source",
        "c-display",
        "removed-display",
    ]);
    const resolve = () => resolveCoverGroup("root", nodeMap, validSet, true);
    const getFileList = () => resolve().coverList.map((item) => item.fileId);
    expect(getFileList()).toEqual(["c-display", "b-source"]);
    expect(resolve().candidateList?.map((item) => item.containerId)).toEqual([
        "b",
        "c",
        "a",
    ]);
    root.customList = ["removed", "a", "b"];
    expect(getFileList()).toEqual(["a-display", "b-source"]);
    root.childList = ["child"];
    expect(getFileList()).toEqual(["b-source"]);
    validSet.delete("b-source");
    expect(getFileList()).toEqual(["c-display"]);
    validSet.clear();
    expect(getFileList()).toEqual([]);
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
