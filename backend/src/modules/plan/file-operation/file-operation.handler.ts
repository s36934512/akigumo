import { lockFileWrites } from "#app/infrastructure/database/file-lock.js";
import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";
import type { FileModel } from "#generated/prisma/models.js";

import type {
    ImportOperationContext,
    ImportOperationHandler,
} from "../execution/execution.types.js";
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

type Transaction = PrismaTypes.TransactionClient;
type FileSources = Awaited<ReturnType<typeof loadFileSources>>;
type FileBinding = PrismaTypes.ImportExecutionFileCreateManyInput;

async function validateFileOperation(
    tx: Transaction,
    operation: FileOperation,
    { identity, provenanceList }: FileSources,
) {
    const { fileId } = operation.input;

    const sourceIdSet = new Set(
        provenanceList.flatMap((entry) =>
            entry.sourceFileId ? [entry.sourceFileId] : [],
        ),
    );

    await lockFileWrites(tx, [fileId], [...sourceIdSet]);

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

    const file = await tx.file.findUnique({
        where: { id: fileId },
    });

    if (!file) {
        if (operation.type !== "FILE_CREATE") {
            throw new Error("FILE_NOT_FOUND");
        }

        const owner = await tx.file.findUnique({
            where: {
                physicalPath: getOriginalPath(fileId),
            },
            select: { id: true },
        });

        if (owner) {
            throw new Error("FILE_PATH_CONFLICT");
        }

        return null;
    }

    if (
        operation.type === "FILE_CREATE" &&
        file.physicalPath !== getOriginalPath(fileId)
    ) {
        throw new Error("FILE_ID_CONFLICT");
    }

    if (file.checksum !== identity.checksum || file.size !== identity.size) {
        throw new Error("FILE_CONTENT_CONFLICT");
    }

    // Another execution may already have restored this file.
    // AVAILABLE files must be verified without modifying their
    // physical content or metadata.
    if (file.storageStatus === "AVAILABLE") {
        if (file.purgedAt !== null) {
            throw new Error("FILE_STORAGE_CONFLICT");
        }
    } else if (
        operation.type !== "FILE_RESTORE" ||
        (file.storageStatus !== "MISSING" && file.storageStatus !== "PURGED")
    ) {
        throw new Error("FILE_STORAGE_CONFLICT");
    }

    return file;
}

async function validateFileProvenance(
    tx: Transaction,
    provenanceList: FileSources["provenanceList"],
) {
    const existingList = await tx.fileProvenance.findMany({
        where: {
            id: {
                in: provenanceList.map((entry) => entry.id),
            },
        },
    });

    const existingMap = new Map(existingList.map((entry) => [entry.id, entry]));

    for (const entry of provenanceList) {
        const stored = existingMap.get(entry.id);

        if (
            stored &&
            (stored.fileId !== entry.fileId ||
                stored.sourceFileId !== entry.sourceFileId ||
                stored.type !== entry.type ||
                stored.originalPath !== entry.originalPath ||
                stored.reused !== entry.reused)
        ) {
            throw new Error("PROVENANCE_CONFLICT");
        }
    }

    return provenanceList.filter((entry) => !existingMap.has(entry.id));
}

async function ensureFileContent(
    operation: FileOperation,
    file: FileModel | null,
    { first, itemList, identity }: FileSources,
    signal: AbortSignal,
) {
    signal.throwIfAborted();

    const available = file?.storageStatus === "AVAILABLE";

    for (const item of itemList) {
        signal.throwIfAborted();

        // publishOriginal verifies the first source during
        // publication or retry.
        if (available || item.id !== first.id) {
            await verifyStagedContent(item.openContent, identity, signal);
        }
    }

    if (available) {
        await requireAvailableContent(file.physicalPath, identity, signal);

        return;
    }

    await publishOriginal(
        first.openContent,
        file?.physicalPath ?? getOriginalPath(operation.input.fileId),
        identity,
        signal,
    );
}

async function persistFile(
    tx: Transaction,
    fileId: string,
    file: FileModel | null,
    { first, identity }: FileSources,
) {
    if (!file) {
        await tx.file.create({
            data: {
                id: fileId,
                physicalPath: getOriginalPath(fileId),
                ...identity,
                storageStatus: "AVAILABLE",
                extensionCode: first.extensionCode,
                mimeType: first.mimeType,
                metadata: first.metadata ?? undefined,
            },
        });

        return;
    }

    if (file.storageStatus !== "AVAILABLE") {
        await tx.file.update({
            where: { id: fileId },
            data: {
                storageStatus: "AVAILABLE",
                purgedAt: null,
            },
        });
    }
}

async function hasExactFileBindings(
    tx: Transaction,
    bindingList: FileBinding[],
) {
    const first = bindingList[0];

    if (!first) {
        return false;
    }

    const { sessionId, executionId, operationId, fileId } = first;

    const itemIdSet = new Set(bindingList.map((entry) => entry.stagingItemId));

    if (itemIdSet.size !== bindingList.length) {
        return false;
    }

    if (
        bindingList.some(
            (entry) =>
                entry.sessionId !== sessionId ||
                entry.executionId !== executionId ||
                entry.operationId !== operationId ||
                entry.fileId !== fileId,
        )
    ) {
        return false;
    }

    const savedList = await tx.importExecutionFile.findMany({
        where: {
            sessionId,
            executionId,
            operationId,
        },
        select: {
            stagingItemId: true,
            fileId: true,
        },
    });

    return (
        savedList.length === itemIdSet.size &&
        savedList.every(
            (entry) =>
                entry.fileId === fileId &&
                itemIdSet.delete(entry.stagingItemId),
        ) &&
        itemIdSet.size === 0
    );
}

async function bindExecutionFile(tx: Transaction, bindingList: FileBinding[]) {
    await tx.importExecutionFile.createMany({
        data: bindingList,
        skipDuplicates: true,
    });

    // The primary key omits operationId and fileId.
    // Verify that all expected bindings were saved exactly.
    if (!(await hasExactFileBindings(tx, bindingList))) {
        throw new Error("IMPORT_FILE_BINDING_CONFLICT");
    }
}

async function saveFile(
    operation: FileOperation,
    { tx, sessionId, executionId, signal }: ImportOperationContext,
) {
    signal.throwIfAborted();

    const { fileId } = operation.input;

    const source = await loadFileSources(tx, sessionId, executionId, operation);

    signal.throwIfAborted();

    const file = await validateFileOperation(tx, operation, source);

    signal.throwIfAborted();

    const missingProvenanceList = await validateFileProvenance(
        tx,
        source.provenanceList,
    );

    const bindingList = source.itemIdList.map(
        (stagingItemId) =>
            ({
                sessionId,
                executionId,
                operationId: operation.operationId,
                stagingItemId,
                fileId,
            }) satisfies FileBinding,
    );

    // File, provenance and bindings commit together.
    // A published original can survive rollback, but a
    // partially owned SQL row cannot.
    const replay = operation.type === "FILE_CREATE" && file !== null;

    if (
        replay &&
        (missingProvenanceList.length ||
            !(await hasExactFileBindings(tx, bindingList)))
    ) {
        throw new Error("FILE_ID_CONFLICT");
    }

    signal.throwIfAborted();

    await ensureFileContent(operation, file, source, signal);

    signal.throwIfAborted();

    if (!replay) {
        await persistFile(tx, fileId, file, source);

        if (missingProvenanceList.length) {
            await tx.fileProvenance.createMany({
                data: missingProvenanceList,
            });
        }

        await bindExecutionFile(tx, bindingList);
    }

    signal.throwIfAborted();

    return {
        fileId,
        stagingItemIdList: source.itemIdList,
    };
}

export const handleFileOperation: ImportOperationHandler = async (context) => {
    const { operation, signal } = context;

    signal.throwIfAborted();

    if (
        operation.type !== "FILE_CREATE" &&
        operation.type !== "FILE_REUSE" &&
        operation.type !== "FILE_RESTORE"
    ) {
        throw new Error("INVALID_FILE_OPERATION");
    }

    try {
        return await saveFile(operation, context);
    } catch (error) {
        signal.throwIfAborted();

        if (error instanceof Error && /^[A-Z_]+$/.test(error.message)) {
            throw error;
        }

        throw new Error("FILE_OPERATION_FAILED", {
            cause: error,
        });
    }
};
