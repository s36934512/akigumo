import { prisma } from "#app/infrastructure/database/prisma.js";
import { loadPlan } from "#app/modules/archive/archive-upload/plan/plan.store.js";
import { validateUploadTarget } from "#app/modules/archive/archive-upload/plan/plan.target.js";
import { ArchiveProjectionSchema } from "../shared/archive-projection.schema.js";

export async function buildUploadLayout(planId: string, fileIdList: string[]) {
    const { data, status } = await loadPlan(planId);
    if (
        status !== "EXECUTING" ||
        !data.selectedIdList ||
        data.selectedIdList.length !== fileIdList.length ||
        fileIdList.some((id, i) => id !== data.selectedIdList?.[i])
    )
        throw new Error("Invalid confirmed batch");
    if (data.target) await validateUploadTarget(data.target);
    const itemMap = new Map(data.itemList.map((i) => [i.id, i]));
    const workList = await prisma.archive.findMany({
        where: {
            type: "WORK",
            id: {
                in: fileIdList.flatMap((id) => itemMap.get(id)?.workId ?? []),
            },
        },
    });
    const workMap = new Map(workList.map((work) => [work.id, work]));
    const groupMap = new Map<string, string[]>();
    const sourceList: { workId: string; sourceId: string }[] = [];
    function place(parent: string, child: string) {
        let list = groupMap.get(parent);
        if (!list) {
            list = [];
            groupMap.set(parent, list);
        }
        list.push(child);
    }
    for (const id of fileIdList) {
        const item = itemMap.get(id);
        if (!item) throw new Error("Missing confirmed file");
        const parent = item.sourceId
            ? (itemMap.get(item.sourceId)?.workId ?? "target")
            : "target";
        if (item.workId) {
            if (!workMap.has(item.workId)) throw new Error("Work not found");
            place(parent, item.workId);
        }
        if (item.sourceOnly) {
            const workId = item.workId ?? data.target?.archiveId;
            if (!workId) throw new Error("Missing source work");
            sourceList.push({ workId, sourceId: id });
        } else place(item.workId ?? parent, id);
    }
    return {
        planId,
        target: data.target,
        revision: data.revision,
        sourceList,
        workList: workList.map((work) => ({
            archiveId: work.id,
            archiveProps: ArchiveProjectionSchema.parse(work),
        })),
        groupList: Array.from(groupMap, ([owner, childList]) => ({
            owner,
            childList,
        })),
    };
}
