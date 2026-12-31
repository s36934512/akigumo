import { requireReadyFiles } from "#app/modules/staging/index.js";

import type { ImportOperationHandler } from "../execution/execution.dispatch.js";
import { requireSavedFiles } from "../execution/execution.resources.js";
import { publicationResultSchema } from "../execution/execution.schema.js";

export const prepareGraphPublication: ImportOperationHandler = async ({
    tx,
    executionId,
    plan,
    operation,
    dependencyResultMap,
    sessionId,
}) => {
    const { input, operationId } = operation;

    if (input.type !== "GRAPH_PUBLISH") {
        throw new Error("INVALID_GRAPH_OPERATION");
    }

    if (
        !input.placements.length &&
        !input.contentUpdates.length &&
        !input.replacements.length &&
        !input.detachments.length
    ) {
        throw new Error("EMPTY_GRAPH_PUBLICATION");
    }

    await requireSavedFiles(tx, executionId, plan);

    const contentList = input.contentUpdates.map((update) => update.content);

    for (const update of input.contentUpdates) {
        const previousId = update.previousPublishOperationId;

        if (!previousId) {
            continue;
        }

        const previous = publicationResultSchema.parse(
            dependencyResultMap.get(previousId),
        );

        if (
            previous.operationId !== previousId ||
            !previous.contentVersionList?.some(
                (item) => item.archiveId === update.archiveId,
            )
        ) {
            throw new Error("INVALID_PREVIOUS_CONTENT_VERSION");
        }
    }

    const itemIdSet = new Set<string>();
    const fileIdSet = new Set<string>();

    for (const condition of operation.preconditions) {
        if (condition.type === "FILE_AVAILABLE") {
            fileIdSet.add(condition.fileId);
        }

        if (condition.type === "STAGING_ITEM_READY") {
            itemIdSet.add(condition.stagingItemId);
        }
    }

    if (itemIdSet.size) {
        await requireReadyFiles(tx, sessionId, [...itemIdSet]);
    }

    const stateList = await tx.entityState.findMany({
        where: {
            id: { in: input.definitions.map((item) => item.stateId) },
        },
        select: {
            id: true,
            name: true,
        },
    });

    const stateMap = new Map(stateList.map((state) => [state.id, state.name]));
    const manifestIdSet = new Set<string>();

    for (const item of input.definitions) {
        if (stateMap.get(item.stateId) !== item.name) {
            throw new Error("ENTITY_STATE_CONFLICT");
        }

        if (item.type === "FILE_CONTAINER") {
            contentList.push(item.content);
        }
    }

    for (const content of contentList) {
        fileIdSet.add(content.fileId);

        if (content.resource) {
            manifestIdSet.add(content.resource.manifestId);
        }
    }

    if (manifestIdSet.size) {
        const idList = [...manifestIdSet];

        await tx.$queryRaw`
            SELECT id FROM resource_manifest 
            WHERE id = ANY(${idList}::uuid[]) 
            ORDER BY id 
            FOR SHARE
        `;

        await tx.$queryRaw`
            SELECT manifest_id FROM resource_entry 
            WHERE manifest_id = ANY(${idList}::uuid[]) 
            FOR SHARE
        `;
    }

    const entryList = await tx.resourceEntry.findMany({
        where: {
            manifestId: { in: [...manifestIdSet] },
        },
        select: {
            manifestId: true,
            path: true,
            fileId: true,
        },
    });

    const entryMap = new Map<string, string>();

    for (const entry of entryList) {
        entryMap.set(`${entry.manifestId}/${entry.path}`, entry.fileId);
        fileIdSet.add(entry.fileId);
    }

    for (const content of contentList) {
        if (!content.resource) {
            continue;
        }

        const { manifestId, path } = content.resource;

        if (entryMap.get(`${manifestId}/${path}`) !== content.fileId) {
            throw new Error("RESOURCE_FILE_MISMATCH");
        }
    }

    if (fileIdSet.size) {
        const idList = [...fileIdSet];

        await tx.$queryRaw`
            SELECT id FROM "file" 
            WHERE id = ANY(${idList}::uuid[]) 
            ORDER BY id 
            FOR SHARE
        `;
    }

    const availableCount = await tx.file.count({
        where: {
            id: { in: [...fileIdSet] },
            storageStatus: "AVAILABLE",
        },
    });

    if (availableCount !== fileIdSet.size) {
        throw new Error("FILE_UNAVAILABLE");
    }

    return { executionId, operationId };
};
