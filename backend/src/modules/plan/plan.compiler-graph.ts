import { v7 } from "uuid";

import type { GraphPublishInput } from "./plan.compiled.schema.js";
import type { ArchivePlan, Content, ParentRef } from "./plan.payload.schema.js";

function emptyPublication(): GraphPublishInput {
    return {
        type: "GRAPH_PUBLISH",
        definitions: [],
        placements: [],
        replacements: [],
        detachments: [],
        contentUpdates: [],
    };
}

export function compilePublications(
    plan: ArchivePlan,
    resolveContent: (
        content: Content,
    ) => GraphPublishInput["contentUpdates"][number]["content"],
    resolveArchive: (ref: string) => { id: string; stateId: string },
) {
    function resolveParent(parent: ParentRef) {
        if (parent.type === "ROOT") {
            return "ROOT";
        }

        return parent.type === "EXISTING"
            ? parent.archiveId
            : resolveArchive(parent.ref).id;
    }

    if (
        !plan.definitions.length &&
        !plan.placements.length &&
        !plan.replacements.length &&
        !plan.detachments.length &&
        !plan.contentUpdates.length
    ) {
        return [];
    }

    const initial = emptyPublication();

    for (const item of plan.definitions) {
        const { id, stateId } = resolveArchive(item.ref);
        const base = { archiveId: id, stateId, name: item.name };
        initial.definitions.push(
            item.type === "ARCHIVE"
                ? { ...base, type: item.type }
                : {
                      ...base,
                      type: item.type,
                      content: resolveContent(item.content),
                  },
        );
    }

    // Combine equal anchors before publication so AFTER and PREPEND cannot reverse groups.
    const groupMap = new Map<string, GraphPublishInput["placements"][number]>();

    for (const { parentRef, placement, childRefList } of plan.placements) {
        const parentId = resolveParent(parentRef);
        const key = JSON.stringify([
            parentId,
            placement.type,
            "anchorArchiveId" in placement && placement.anchorArchiveId,
        ]);
        const group = groupMap.get(key) ?? {
            parentId,
            placement,
            childList: [],
        };

        for (const child of childRefList) {
            group.childList.push({
                archiveId: resolveParent(child),
                placementId: v7(),
            });
        }

        groupMap.set(key, group);
    }

    initial.placements = [...groupMap.values()];

    for (const item of plan.replacements) {
        const parentId = resolveParent(item.parentRef);
        const childList = item.childRefList.map((child) => ({
            archiveId: resolveParent(child),
            placementId: v7(),
        }));
        initial.replacements.push(
            item.type === "SINGLE"
                ? {
                      type: item.type,
                      parentId,
                      childList,
                      targetArchiveId: item.targetArchiveId,
                  }
                : { type: item.type, parentId, childList },
        );
    }

    initial.detachments = plan.detachments.map(
        ({ parentRef, childArchiveIdList }) => ({
            parentId: resolveParent(parentRef),
            childArchiveIdList,
        }),
    );

    // Keep the structural edits together, after all updates that rely on the
    // original containment. Each publication can change at most one FC version.
    const publicationList: {
        operationId: string;
        input: GraphPublishInput;
        dependencyIdList: string[];
    }[] = [];
    const previousMap = new Map<string, string>();

    for (const { archiveId, versionList } of plan.contentUpdates) {
        for (const version of versionList) {
            const previousPublishOperationId =
                previousMap.get(archiveId) ?? null;
            const input = emptyPublication();
            input.contentUpdates.push({
                archiveId,
                content: resolveContent(version),
                previousPublishOperationId,
            });
            const operationId = v7();
            const prior = publicationList.at(-1);
            const dependencySet = new Set<string>();
            if (prior) {
                dependencySet.add(prior.operationId);
            }
            if (previousPublishOperationId) {
                dependencySet.add(previousPublishOperationId);
            }
            publicationList.push({
                operationId,
                input,
                dependencyIdList: [...dependencySet],
            });
            previousMap.set(archiveId, operationId);
        }
    }

    const last = publicationList.at(-1);

    if (last) {
        initial.contentUpdates = last.input.contentUpdates;
        last.input = initial;
    } else {
        publicationList.push({
            operationId: v7(),
            input: initial,
            dependencyIdList: [],
        });
    }

    return publicationList;
}
