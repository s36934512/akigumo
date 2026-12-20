import type {
    AssociationChange,
    AssociationMap,
    AssociationMode,
} from "../model/concept-set.types";

export function calculateIntersections(draft: AssociationMap, conceptIdList: string[]) {
    if (!conceptIdList.length || conceptIdList.length > 3) return [];
    const regionList = Array.from({ length: 2 ** conceptIdList.length }, () => new Set<string>());
    for (const [archiveId, memberSet] of draft) {
        const mask = conceptIdList.reduce(
            (value, id, index) => (memberSet.has(id) ? value | (1 << index) : value),
            0,
        );
        regionList[mask].add(archiveId);
    }
    return regionList;
}

export function getRegionTarget(conceptIdList: string[], mask: number, mode: AssociationMode) {
    const targetMap = new Map<string, boolean>();
    conceptIdList.forEach((id, index) => {
        const included = !!(mask & (1 << index));
        if (included || mode === "replace") targetMap.set(id, included);
    });
    return targetMap;
}

export function calculateAssociationDiff(original: AssociationMap, draft: AssociationMap) {
    const changeList: AssociationChange[] = [];
    for (const [archiveId, memberSet] of draft) {
        const previous = original.get(archiveId);
        if (!previous || previous === memberSet) continue;
        const addConceptIdList = [...memberSet].filter((id) => !previous.has(id));
        const removeConceptIdList = [...previous].filter((id) => !memberSet.has(id));
        if (addConceptIdList.length || removeConceptIdList.length) {
            changeList.push({ archiveId, addConceptIdList, removeConceptIdList });
        }
    }
    return changeList;
}

// Record only effective edits. Reversing a batch exchanges the two ID lists.
export function planAssociationChanges(
    draft: AssociationMap,
    archiveIdList: string[],
    targetMap: ReadonlyMap<string, boolean>,
) {
    const changeList: AssociationChange[] = [];
    for (const archiveId of archiveIdList) {
        const memberSet = draft.get(archiveId);
        if (!memberSet) continue;
        const addConceptIdList: string[] = [];
        const removeConceptIdList: string[] = [];
        for (const [id, included] of targetMap) {
            if (memberSet.has(id) !== included)
                (included ? addConceptIdList : removeConceptIdList).push(id);
        }
        if (addConceptIdList.length || removeConceptIdList.length)
            changeList.push({ archiveId, addConceptIdList, removeConceptIdList });
    }
    return changeList;
}

export function applyAssociationChanges(
    draft: AssociationMap,
    changeList: AssociationChange[],
    reverse = false,
): AssociationMap {
    const nextMap = new Map(draft);
    for (const change of changeList) {
        const memberSet = new Set(draft.get(change.archiveId));
        const { addConceptIdList, removeConceptIdList } = change;
        for (const id of reverse ? addConceptIdList : removeConceptIdList) memberSet.delete(id);
        for (const id of reverse ? removeConceptIdList : addConceptIdList) memberSet.add(id);
        nextMap.set(change.archiveId, memberSet);
    }
    return nextMap;
}

export function summarizeChanges(changeList: AssociationChange[]) {
    const conceptMap = new Map<string, { added: number; removed: number }>();
    let added = 0;
    let removed = 0;
    for (const { addConceptIdList, removeConceptIdList } of changeList) {
        added += addConceptIdList.length;
        removed += removeConceptIdList.length;
        for (const [key, idList] of [
            ["added", addConceptIdList],
            ["removed", removeConceptIdList],
        ] as const) {
            for (const id of idList) {
                const count = conceptMap.get(id) ?? { added: 0, removed: 0 };
                count[key]++;
                conceptMap.set(id, count);
            }
        }
    }
    return { added, removed, conceptMap };
}
