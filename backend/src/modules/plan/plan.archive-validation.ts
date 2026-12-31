import { z } from "zod";

import { readPlanGraph } from "./plan.graph-repository.js";
import type {
    ArchiveDefinition,
    ArchiveRef,
    ExpectedChild,
    ImportPlanPayload,
    ParentRef,
} from "./plan.payload.schema.js";
import type { ValidationContext } from "./plan.validation-context.js";

function getNodeKey(ref: ParentRef) {
    if (ref.type === "ROOT") {
        return "ROOT";
    }

    return ref.type === "PLANNED" ? `new:${ref.ref}` : ref.archiveId;
}

function checkPlannedGraph(
    payload: ImportPlanPayload,
    edgeMap: Map<string, Set<string>>,
    targetKey: string,
    ctx: ValidationContext,
) {
    const reachableSet = new Set([targetKey]);

    for (const parent of reachableSet) {
        for (const child of edgeMap.get(parent) ?? []) {
            reachableSet.add(child);
        }
    }

    // Topological removal also detects cycles in disconnected components.
    const degreeMap = new Map<string, number>();
    payload.archivePlan.definitions.forEach(({ ref }, index) => {
        const key = `new:${ref}`;

        if (!reachableSet.has(key)) {
            ctx.report(
                "UNREACHABLE_ARCHIVE",
                `archivePlan.definitions[${index}]`,
                ref,
            );
        }

        degreeMap.set(key, 0);
    });

    for (const [parent, childSet] of edgeMap) {
        if (!degreeMap.has(parent)) {
            continue;
        }

        for (const key of childSet) {
            const count = degreeMap.get(key);

            if (count !== undefined) {
                degreeMap.set(key, count + 1);
            }
        }
    }

    const queue = [...degreeMap.keys()].filter(
        (key) => degreeMap.get(key) === 0,
    );

    for (const parent of queue) {
        degreeMap.delete(parent);

        for (const key of edgeMap.get(parent) ?? []) {
            const count = degreeMap.get(key);

            if (count === undefined) {
                continue;
            }

            degreeMap.set(key, count - 1);

            if (count === 1) {
                queue.push(key);
            }
        }
    }

    if (degreeMap.size) {
        ctx.report(
            "ARCHIVE_CYCLE",
            "archivePlan",
            ...[...degreeMap.keys()].map((key) => key.slice(4)),
        );
    }
}

export async function validateArchivePlan(
    payload: ImportPlanPayload,
    ctx: ValidationContext,
) {
    const { target, archivePlan: plan } = payload;
    const { report, expect } = ctx;
    const targetRef =
        target.type === "ROOT"
            ? target
            : ({
                  type: "EXISTING",
                  archiveId: target.archiveId,
              } satisfies ParentRef);
    const targetKey = getNodeKey(targetRef);
    const definitionMap = new Map<string, ArchiveDefinition["type"]>();
    plan.definitions.forEach(({ ref, type }, index) => {
        if (definitionMap.has(ref)) {
            report(
                "DUPLICATE_REF",
                `archivePlan.definitions[${index}].ref`,
                ref,
            );
        }
        definitionMap.set(ref, type);
    });
    const referenceMap = new Map<string, string>();

    if (target.type !== "ROOT") {
        referenceMap.set(target.archiveId, "target.archiveId");
    }

    const attachedIdSet = new Set<string>();
    const edgeMap = new Map<string, Set<string>>();
    const removalMap = new Map<string, string>();
    const anchorMap = new Map<string, string>();
    const additionMap = new Map<string, string>();
    let allPath: string | undefined;

    function checkParent(parent: ParentRef, path: string) {
        const key = getNodeKey(parent);

        if (parent.type === "PLANNED") {
            const type = definitionMap.get(parent.ref);

            if (!type) {
                report("MISSING_ARCHIVE_PLAN", path, parent.ref);
            } else if (type !== "ARCHIVE") {
                report("INVALID_PARENT", path, parent.ref);
            }
        } else if (key !== targetKey || target.type === "FILE_CONTAINER") {
            report("PARENT_OUT_OF_SCOPE", path, key);
        }

        return key;
    }

    function addChildren(
        parent: ParentRef,
        childList: ArchiveRef[],
        path: string,
        replaceAll = false,
    ) {
        const key = checkParent(parent, `${path}.parentRef`);
        const childSet = edgeMap.get(key) ?? new Set<string>();
        edgeMap.set(key, childSet);
        childList.forEach((child, index) => {
            const field = `${path}.childRefList[${index}]`;
            const id = getNodeKey(child);

            if (child.type === "PLANNED") {
                if (!definitionMap.has(child.ref)) {
                    report("MISSING_ARCHIVE_PLAN", field, child.ref);
                }
            } else {
                referenceMap.set(id, field);
                attachedIdSet.add(id);

                if (key === targetKey && !replaceAll) {
                    additionMap.set(id, field);
                }
            }

            if (childSet.has(id)) {
                report("DUPLICATE_CONTAINMENT", field, key, id);
            }

            childSet.add(id);
        });
    }

    function removeChild(id: string, path: string) {
        if (removalMap.has(id)) {
            report("CONFLICTING_REMOVAL", path, id);
        }

        removalMap.set(id, path);
        referenceMap.set(id, path);
    }

    plan.replacements.forEach((item, index) => {
        const path = `archivePlan.replacements[${index}]`;

        if (item.parentRef.type === "PLANNED") {
            report("EXPECTED_EXISTING_PARENT", path, item.parentRef.ref);
        }

        if (item.type === "ALL") {
            if (item.parentRef.type === "ROOT") {
                report("ROOT_REPLACE_ALL", path);
            }

            if (allPath) {
                report("CONFLICTING_REPLACEMENT", path, allPath);
            }

            allPath = path;
        } else {
            removeChild(item.targetArchiveId, `${path}.targetArchiveId`);
        }

        addChildren(
            item.parentRef,
            item.childRefList,
            path,
            item.type === "ALL",
        );
    });

    plan.detachments.forEach((item, index) => {
        const path = `archivePlan.detachments[${index}]`;

        checkParent(item.parentRef, `${path}.parentRef`);

        if (item.parentRef.type === "PLANNED") {
            report("EXPECTED_EXISTING_PARENT", path, item.parentRef.ref);
        }

        item.childArchiveIdList.forEach((id, offset) => {
            removeChild(id, `${path}.childArchiveIdList[${offset}]`);
        });
    });

    plan.placements.forEach(({ parentRef, childRefList, placement }, index) => {
        const path = `archivePlan.placements[${index}]`;

        if (allPath && getNodeKey(parentRef) === targetKey) {
            report("CONFLICTING_PLACEMENT", path, allPath);
        }

        if ("anchorArchiveId" in placement) {
            const field = `${path}.placement.anchorArchiveId`;

            if (parentRef.type === "PLANNED") {
                report("INVALID_ANCHOR", field, placement.anchorArchiveId);
            }

            anchorMap.set(placement.anchorArchiveId, field);
            referenceMap.set(placement.anchorArchiveId, field);
        }

        addChildren(parentRef, childRefList, path);
    });

    if (allPath && removalMap.size) {
        report("CONFLICTING_REPLACEMENT", allPath, ...removalMap.keys());
    }

    for (const [id, path] of removalMap) {
        if (anchorMap.has(id) || additionMap.has(id)) {
            report("CONFLICTING_CONTAINMENT", path, id);
        }
    }

    plan.contentUpdates.forEach(({ archiveId }, index) => {
        referenceMap.set(
            archiveId,
            `archivePlan.contentUpdates[${index}].archiveId`,
        );
    });

    checkPlannedGraph(payload, edgeMap, targetKey, ctx);

    const graph = await readPlanGraph(
        target,
        [...referenceMap.keys()],
        [...attachedIdSet],
        !!allPath && target.type === "ARCHIVE",
    );

    if (!graph) {
        report("INVALID_GRAPH_SNAPSHOT", "target", targetKey);
        return;
    }

    const archiveMap = new Map(
        graph.archiveList.map((item) => [item.id, item]),
    );

    for (const [archiveId, path] of referenceMap) {
        const node = archiveMap.get(archiveId);

        if (!node) {
            report("ARCHIVE_NOT_FOUND", path, archiveId);
            continue;
        }

        expect({ type: "ARCHIVE_EXISTS", archiveId });

        if (node.container && node.displayList.length !== 1) {
            report("INVALID_FC_CONTENT", path, archiveId);
        }

        if (node.ancestor) {
            report("ARCHIVE_CYCLE", path, archiveId, targetKey);
        }

        if (
            archiveId === targetKey &&
            node.container !== (target.type === "FILE_CONTAINER")
        ) {
            report("TARGET_TYPE_MISMATCH", "target", archiveId);
        }
    }

    const childMap = new Map(
        graph.childList.map((child) => [child.archiveId, child]),
    );

    if (childMap.size !== graph.childList.length) {
        report("AMBIGUOUS_CONTAINMENT", "target", targetKey);
    }

    for (const [id, field] of additionMap) {
        if (childMap.has(id)) {
            report("DUPLICATE_CONTAINMENT", field, targetKey, id);
        }
    }

    const placementOwnerMap = new Map<string, string>();
    function getPlacement(archiveId: string, path: string) {
        const child = childMap.get(archiveId);

        if (!child) {
            report("CONTAINMENT_NOT_FOUND", path, targetKey, archiveId);
            return;
        }

        if (ctx.stage === "DRAFT") {
            return;
        }

        const placement = z.uuid().safeParse(child.placementId);

        if (!placement.success) {
            report("MISSING_PLACEMENT_ID", path, targetKey, archiveId);
            return;
        }

        const owner = placementOwnerMap.get(placement.data);

        if (owner && owner !== archiveId) {
            report(
                "AMBIGUOUS_PLACEMENT",
                path,
                owner,
                archiveId,
                placement.data,
            );
        }

        placementOwnerMap.set(placement.data, archiveId);

        return { archiveId, placementId: placement.data };
    }

    function expectPlacement(childArchiveId: string, path: string) {
        const child = getPlacement(childArchiveId, path);

        if (child) {
            expect({
                type: "EXPECTED_CONTAINMENT",
                parentRef: targetRef,
                childArchiveId,
                placementId: child.placementId,
            });
        }
    }

    for (const [id, path] of anchorMap) {
        expectPlacement(id, path);
    }

    for (const [id, path] of removalMap) {
        expectPlacement(id, path);
    }

    if (allPath) {
        const childList: ExpectedChild[] = [];

        for (const id of [...childMap.keys()].sort((a, b) =>
            a.localeCompare(b),
        )) {
            const child = getPlacement(id, allPath);

            if (child) {
                childList.push(child);
            }
        }

        expect({ type: "EXPECTED_CHILDREN", parentRef: targetRef, childList });
    }

    plan.contentUpdates.forEach(({ archiveId }, index) => {
        const path = `archivePlan.contentUpdates[${index}].archiveId`;
        const node = archiveMap.get(archiveId);

        if (!node?.container) {
            report("EXPECTED_FILE_CONTAINER", path, archiveId);
        }

        if (target.type === "FILE_CONTAINER") {
            if (archiveId !== target.archiveId) {
                report("UPDATE_OUT_OF_SCOPE", path, archiveId);
            }
        } else {
            expectPlacement(archiveId, path);
        }

        const validFromRevision = node?.displayList[0]?.revision;

        if (validFromRevision && /^\d+$/.test(validFromRevision)) {
            expect({
                type: "EXPECTED_CONTENT_VERSION",
                archiveId,
                validFromRevision,
            });
        } else if (ctx.stage !== "DRAFT") {
            report("MISSING_CONTENT_REVISION", path, archiveId);
        }
    });

    return graph.revision;
}
