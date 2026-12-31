import { v5 } from "uuid";

import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";
import {
    getSourceDirectories,
    lockFileSources,
} from "#app/modules/staging/index.js";

import type { CompiledOperation } from "../plan.compiled.schema.js";

export type FileOperation = Extract<
    CompiledOperation,
    { type: "FILE_CREATE" | "FILE_REUSE" | "FILE_RESTORE" }
>;

export async function loadFileSources(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    executionId: string,
    operation: FileOperation,
) {
    const { fileId, sourceList } = operation.input;
    const savedList = await tx.importExecutionFile.findMany({
        where: {
            executionId,
            sessionId,
            operationId: { in: operation.dependencyIdList },
        },
        select: {
            stagingItemId: true,
            fileId: true,
        },
    });
    const sourceFileMap = new Map(
        savedList.map((entry) => [entry.stagingItemId, entry.fileId]),
    );
    const itemIdList = sourceList.map((source) => source.stagingItemId);

    const itemList = await lockFileSources(tx, sessionId, itemIdList);

    if (itemList.length !== sourceList.length) {
        throw new Error("STAGING_ITEM_NOT_READY");
    }

    const itemMap = new Map(itemList.map((item) => [item.id, item]));
    const first = itemMap.get(itemIdList[0]);

    if (
        !first?.checksum ||
        !/^[0-9a-f]{64}$/.test(first.checksum) ||
        first.size === null ||
        first.size < 0n
    ) {
        throw new Error("INVALID_STAGING_CONTENT");
    }

    const identity = { checksum: first.checksum, size: first.size };

    const directoryMap = new Map<
        string,
        Pick<typeof first, "name" | "parentId" | "derivationId" | "origin">
    >();
    let parentSet = new Set(
        itemList.flatMap((item) => (item.parentId ? [item.parentId] : [])),
    );

    while (parentSet.size) {
        const directoryList = await getSourceDirectories(tx, sessionId, [
            ...parentSet,
        ]);

        if (directoryList.length !== parentSet.size) {
            throw new Error("INVALID_SOURCE_DIRECTORY");
        }

        for (const directory of directoryList) {
            directoryMap.set(directory.id, directory);
        }

        parentSet = new Set(
            directoryList.flatMap(({ parentId }) =>
                parentId && !directoryMap.has(parentId) ? [parentId] : [],
            ),
        );
    }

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
                    !part ||
                    part === "." ||
                    part === ".." ||
                    /[/\\\0]/.test(part),
            )
        ) {
            throw new Error("INVALID_ORIGINAL_PATH");
        }

        return {
            id: v5(item.id, operation.operationId),
            type: source.origin,
            fileId,
            sourceFileId: extracted ? source.sourceFileId : null,
            originalPath: partList.reverse().join("/"),
            reused: operation.type === "FILE_REUSE",
        } satisfies PrismaTypes.FileProvenanceCreateManyInput;
    });

    return { identity, first, itemList, itemIdList, provenanceList };
}
