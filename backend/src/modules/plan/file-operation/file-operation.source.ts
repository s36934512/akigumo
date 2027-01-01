import { v5 } from "uuid";

import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";
import {
    getSourceDirectories,
    lockFileSources,
} from "#app/modules/staging/index.js";
import { uniqueArray } from "#app/utils/array.js";

import type { CompiledOperation } from "../plan.compiled.schema.js";

export type FileOperation = Extract<
    CompiledOperation,
    { type: "FILE_CREATE" | "FILE_REUSE" | "FILE_RESTORE" }
>;

type Transaction = PrismaTypes.TransactionClient;

type SourceItem = Awaited<ReturnType<typeof lockFileSources>>[number];

type SourceDirectory = Awaited<ReturnType<typeof getSourceDirectories>>[number];

async function getSourceFileMap(
    tx: Transaction,
    sessionId: string,
    executionId: string,
    operation: FileOperation,
) {
    const sourceItemIdList = operation.input.sourceList.flatMap((source) =>
        source.origin === "EXTRACTION" ? [source.sourceItemId] : [],
    );

    const sourceFileMap = new Map<string, string>();

    if (!sourceItemIdList.length) {
        return sourceFileMap;
    }

    const savedList = await tx.importExecutionFile.findMany({
        where: {
            executionId,
            sessionId,
            operationId: { in: operation.dependencyIdList },
            stagingItemId: { in: uniqueArray(sourceItemIdList) },
        },
        select: {
            stagingItemId: true,
            fileId: true,
        },
    });

    for (const { stagingItemId, fileId } of savedList) {
        const existingFileId = sourceFileMap.get(stagingItemId);

        if (existingFileId !== undefined && existingFileId !== fileId) {
            throw new Error("CONFLICTING_SOURCE_FILE");
        }

        sourceFileMap.set(stagingItemId, fileId);
    }

    return sourceFileMap;
}

async function getSourceDirectoryMap(
    tx: Transaction,
    sessionId: string,
    itemList: SourceItem[],
) {
    const directoryMap = new Map<string, SourceDirectory>();

    let parentSet = new Set(
        itemList.flatMap((item) => (item.parentId ? [item.parentId] : [])),
    );

    while (parentSet.size) {
        const directoryList = await getSourceDirectories(tx, sessionId, [
            ...parentSet,
        ]);

        for (const directory of directoryList) {
            directoryMap.set(directory.id, directory);
        }

        for (const parentId of parentSet) {
            if (!directoryMap.has(parentId)) {
                throw new Error("INVALID_SOURCE_DIRECTORY");
            }
        }

        parentSet = new Set(
            directoryList.flatMap(({ parentId }) =>
                parentId && !directoryMap.has(parentId) ? [parentId] : [],
            ),
        );
    }

    return directoryMap;
}

function resolveOriginalPath(
    item: SourceItem,
    directoryMap: ReadonlyMap<string, SourceDirectory>,
) {
    const partList = [item.name];
    const visitedSet = new Set<string>();

    let parentId = item.parentId;

    while (parentId) {
        const directory = directoryMap.get(parentId);

        if (
            !directory ||
            visitedSet.has(parentId) ||
            directory.origin !== item.origin ||
            directory.derivationId !== item.derivationId
        ) {
            throw new Error("INVALID_SOURCE_DIRECTORY");
        }

        visitedSet.add(parentId);
        partList.push(directory.name);

        parentId = directory.parentId;
    }

    if (
        partList.some(
            (part) =>
                !part || part === "." || part === ".." || /[/\\\0]/.test(part),
        )
    ) {
        throw new Error("INVALID_ORIGINAL_PATH");
    }

    return partList.reverse().join("/");
}

export async function loadFileSources(
    tx: Transaction,
    sessionId: string,
    executionId: string,
    operation: FileOperation,
) {
    const { fileId, sourceList } = operation.input;

    if (!sourceList.length) {
        throw new Error("EMPTY_FILE_SOURCE");
    }

    const itemIdList = sourceList.map((source) => source.stagingItemId);

    if (new Set(itemIdList).size !== itemIdList.length) {
        throw new Error("DUPLICATE_FILE_SOURCE");
    }

    const sourceFileMap = await getSourceFileMap(
        tx,
        sessionId,
        executionId,
        operation,
    );

    const itemList = await lockFileSources(tx, sessionId, itemIdList);

    const itemMap = new Map(itemList.map((item) => [item.id, item]));

    if (itemIdList.some((itemId) => !itemMap.has(itemId))) {
        throw new Error("STAGING_ITEM_NOT_READY");
    }

    const first = itemMap.get(itemIdList[0]);

    if (
        !first?.checksum ||
        !/^[0-9a-f]{64}$/.test(first.checksum) ||
        first.size === null ||
        first.size < 0n
    ) {
        throw new Error("INVALID_STAGING_CONTENT");
    }

    const identity = {
        checksum: first.checksum,
        size: first.size,
    };

    const directoryMap = await getSourceDirectoryMap(tx, sessionId, itemList);

    const provenanceList = sourceList.map((source) => {
        const item = itemMap.get(source.stagingItemId);

        if (
            !item ||
            item.checksum !== identity.checksum ||
            item.size !== identity.size
        ) {
            throw new Error("STAGING_CONTENT_MISMATCH");
        }

        const extracted = source.origin === "EXTRACTION";

        if (
            item.origin !== source.origin ||
            item.derivation?.sourceItemId !==
                (extracted ? source.sourceItemId : undefined) ||
            (extracted &&
                sourceFileMap.get(source.sourceItemId) !== source.sourceFileId)
        ) {
            throw new Error("INVALID_FILE_SOURCE");
        }

        return {
            id: v5(item.id, operation.operationId),
            type: source.origin,
            fileId,
            sourceFileId: extracted ? source.sourceFileId : null,
            originalPath: resolveOriginalPath(item, directoryMap),
            reused: operation.type === "FILE_REUSE",
        } satisfies PrismaTypes.FileProvenanceCreateManyInput;
    });

    return {
        identity,
        first,
        itemList,
        itemIdList,
        provenanceList,
    };
}
