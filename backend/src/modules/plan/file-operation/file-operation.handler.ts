import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";
import { uniqueArray } from "#app/utils/array.js";

import type {
    ImportOperationContext,
    ImportOperationHandler,
} from "../execution/execution.dispatch.js";
import {
    type FileOperation,
    loadFileSources,
} from "./file-operation.source.js";
import {
    getOriginalPath,
    publishOriginal,
    requireAvailableContent,
    verifyStagedContent,
} from "./file-operation.storage.js";

async function lockFileSet(
    tx: PrismaTypes.TransactionClient,
    fileId: string,
    sourceIdSet: Set<string>,
) {
    // CREATE has no row to lock yet. Existing files also block concurrent SQL updates.
    await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(hashtextextended(${fileId}::uuid::text, 0))
    `;

    const idList = uniqueArray([fileId, ...sourceIdSet]);

    await tx.$queryRaw`
        SELECT id FROM "file" 
        WHERE id = ANY(${idList}::uuid[]) 
        ORDER BY id 
        FOR UPDATE
    `;

    if (sourceIdSet.size) {
        const count = await tx.file.count({
            where: {
                id: { in: [...sourceIdSet] },
                storageStatus: "AVAILABLE",
            },
        });

        if (count !== sourceIdSet.size) {
            throw new Error("SOURCE_FILE_UNAVAILABLE");
        }
    }
}

async function saveFile(
    operation: FileOperation,
    { tx, sessionId, executionId, signal }: ImportOperationContext,
) {
    const { fileId } = operation.input;
    const { identity, first, itemList, itemIdList, provenanceList } =
        await loadFileSources(tx, sessionId, executionId, operation);
    const sourceIdSet = new Set(
        provenanceList.flatMap((entry) =>
            entry.sourceFileId ? [entry.sourceFileId] : [],
        ),
    );

    await lockFileSet(tx, fileId, sourceIdSet);

    const file = await tx.file.findUnique({ where: { id: fileId } });
    const creating = operation.type === "FILE_CREATE";
    const restoring = operation.type === "FILE_RESTORE";

    if (!file && !creating) {
        throw new Error("FILE_NOT_FOUND");
    }

    if (
        file &&
        (file.checksum !== identity.checksum || file.size !== identity.size)
    ) {
        throw new Error("FILE_CONTENT_CONFLICT");
    }

    const physicalPath = file?.physicalPath ?? getOriginalPath(fileId);

    if (
        !file &&
        (await tx.file.findUnique({
            where: { physicalPath },
            select: { id: true },
        }))
    ) {
        throw new Error("FILE_PATH_CONFLICT");
    }

    const existingList = await tx.fileProvenance.findMany({
        where: { id: { in: provenanceList.map((entry) => entry.id) } },
    });

    const existingMap = new Map(existingList.map((entry) => [entry.id, entry]));

    for (const entry of provenanceList) {
        const stored = existingMap.get(entry.id);

        if (
            stored &&
            (stored.fileId !== fileId ||
                stored.sourceFileId !== entry.sourceFileId ||
                stored.type !== entry.type ||
                stored.originalPath !== entry.originalPath ||
                stored.reused !== entry.reused)
        ) {
            throw new Error("PROVENANCE_CONFLICT");
        }
    }

    if (
        creating &&
        file &&
        (physicalPath !== getOriginalPath(fileId) ||
            existingMap.size !== provenanceList.length)
    ) {
        throw new Error("FILE_ID_CONFLICT");
    }

    if (file && !restoring && file.storageStatus !== "AVAILABLE") {
        throw new Error("FILE_STORAGE_CONFLICT");
    }

    if (creating || restoring) {
        for (const item of itemList) {
            await verifyStagedContent(item.openContent, identity, signal);
        }
    }

    if (file?.storageStatus === "AVAILABLE") {
        await requireAvailableContent(physicalPath, identity, signal);
    } else {
        await publishOriginal(
            first.openContent,
            physicalPath,
            identity,
            signal,
        );
    }

    if (!file) {
        await tx.file.create({
            data: {
                id: fileId,
                physicalPath,
                ...identity,
                storageStatus: "AVAILABLE",
                extensionCode: first.extensionCode,
                mimeType: first.mimeType,
                metadata: first.metadata ?? undefined,
            },
        });
    } else if (
        restoring &&
        (file.storageStatus !== "AVAILABLE" || file.purgedAt !== null)
    ) {
        await tx.file.update({
            where: { id: fileId },
            data: {
                storageStatus: "AVAILABLE",
                purgedAt: null,
            },
        });
    }

    const missingList = provenanceList.filter(
        (entry) => !existingMap.has(entry.id),
    );

    if (missingList.length) {
        await tx.fileProvenance.createMany({ data: missingList });
    }

    const operationId = operation.operationId;

    await tx.importExecutionFile.createMany({
        data: itemIdList.map((stagingItemId) => ({
            sessionId,
            executionId,
            operationId,
            stagingItemId,
            fileId,
        })),
        skipDuplicates: true,
    });

    const savedCount = await tx.importExecutionFile.count({
        where: {
            sessionId,
            executionId,
            operationId,
            fileId,
            stagingItemId: { in: itemIdList },
        },
    });

    if (savedCount !== itemIdList.length) {
        throw new Error("IMPORT_FILE_BINDING_CONFLICT");
    }

    return { fileId, stagingItemIdList: itemIdList };
}

export const handleFileOperation: ImportOperationHandler = async (context) => {
    const { operation, tx } = context;

    if (
        operation.type !== "FILE_CREATE" &&
        operation.type !== "FILE_REUSE" &&
        operation.type !== "FILE_RESTORE"
    ) {
        throw new Error("INVALID_FILE_OPERATION");
    }

    // Dispatch records failures in the outer transaction. Never commit partial business writes.
    await tx.$executeRaw`SAVEPOINT import_file`;

    try {
        return await saveFile(operation, context);
    } catch (error) {
        await tx.$executeRaw`ROLLBACK TO SAVEPOINT import_file`;

        if (error instanceof Error && /^[A-Z_]+$/.test(error.message)) {
            throw error;
        }

        throw new Error("FILE_OPERATION_FAILED", { cause: error });
    }
};
