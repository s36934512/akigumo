import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";

import type { ImportOperationHandler } from "../execution/execution.dispatch.js";
import { requireSavedFiles } from "../execution/execution.resources.js";
import { requireAvailableContent } from "../file-operation/file-operation.storage.js";
import type { OperationInput } from "../plan.compiled.schema.js";
import {
    findResourcePathConflict,
    isResourcePath,
} from "../plan.resource-path.js";

type ManifestInput = Extract<
    OperationInput,
    { type: "MANIFEST_CREATE" | "MANIFEST_REUSE" | "MANIFEST_PATCH" }
>;

function buildEntryMap(entryList: ManifestInput["entries"]) {
    const entryMap = new Map<string, string>();

    for (const { path, fileId } of entryList) {
        if (!isResourcePath(path)) {
            throw new Error("INVALID_RESOURCE_PATH");
        }

        if (entryMap.has(path)) {
            throw new Error("DUPLICATE_RESOURCE_PATH");
        }

        entryMap.set(path, fileId);
    }

    if (findResourcePathConflict(entryMap)) {
        throw new Error("RESOURCE_PATH_CONFLICT");
    }

    return entryMap;
}

function checkSnapshot(
    actual: Map<string, string>,
    expected: Map<string, string>,
) {
    if (actual.size !== expected.size) {
        throw new Error("MANIFEST_CONTENT_CONFLICT");
    }

    for (const [path, fileId] of expected) {
        if (actual.get(path) !== fileId) {
            throw new Error("MANIFEST_CONTENT_CONFLICT");
        }
    }
}

function applyManifestPatch(
    base: ManifestInput["entries"],
    changes: Extract<ManifestInput, { type: "MANIFEST_PATCH" }>["changes"],
) {
    const entryMap = buildEntryMap(base);
    const changedSet = new Set<string>();

    for (const change of changes) {
        if (!isResourcePath(change.path)) {
            throw new Error("INVALID_RESOURCE_PATH");
        }

        if (changedSet.has(change.path)) {
            throw new Error("DUPLICATE_RESOURCE_PATH");
        }

        changedSet.add(change.path);

        if (change.type === "SET") {
            entryMap.set(change.path, change.fileId);
        } else if (!entryMap.delete(change.path)) {
            throw new Error("RESOURCE_NOT_FOUND");
        }
    }

    if (findResourcePathConflict(entryMap)) {
        throw new Error("RESOURCE_PATH_CONFLICT");
    }

    return entryMap;
}

async function verifyManifestFiles(
    tx: PrismaTypes.TransactionClient,
    entryMap: Map<string, string>,
    signal: AbortSignal,
) {
    const fileIdList = [...new Set(entryMap.values())];

    if (!fileIdList.length) {
        return;
    }

    await tx.$queryRaw`
        SELECT id FROM "file" 
        WHERE id = ANY(${fileIdList}::uuid[]) 
        ORDER BY id 
        FOR SHARE
    `;

    const fileList = await tx.file.findMany({
        where: {
            id: { in: fileIdList },
            storageStatus: "AVAILABLE",
        },
        select: {
            physicalPath: true,
            checksum: true,
            size: true,
        },
    });

    if (fileList.length !== fileIdList.length) {
        throw new Error("FILE_UNAVAILABLE");
    }

    for (const file of fileList) {
        await requireAvailableContent(file.physicalPath, file, signal);
    }
}

async function saveManifest(
    tx: PrismaTypes.TransactionClient,
    input: ManifestInput,
    signal: AbortSignal,
) {
    const { manifestId } = input;
    const expected = buildEntryMap(input.entries);
    const idList = [manifestId];

    if (input.type === "MANIFEST_PATCH") {
        if (input.baseManifestId === manifestId) {
            throw new Error("MANIFEST_ID_CONFLICT");
        }

        idList.push(input.baseManifestId);
    }

    // Serialize even the first insert. Lock referenced snapshots and their entries
    // until the operation result commits with the complete new snapshot.
    await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(hashtextextended(${manifestId}::uuid::text, 1))
    `;

    await tx.$queryRaw`
        SELECT id FROM resource_manifest 
        WHERE id = ANY(${idList}::uuid[]) 
        ORDER BY id 
        FOR UPDATE
    `;

    await tx.$queryRaw`
        SELECT manifest_id FROM resource_entry 
        WHERE manifest_id = ANY(${idList}::uuid[]) 
        FOR SHARE
    `;

    const manifestList = await tx.resourceManifest.findMany({
        where: {
            id: { in: idList },
        },
        select: {
            id: true,
            entries: {
                select: {
                    path: true,
                    fileId: true,
                },
            },
        },
    });

    const existing = manifestList.find((row) => row.id === manifestId);

    if (!existing && input.type === "MANIFEST_REUSE") {
        throw new Error("MANIFEST_NOT_FOUND");
    }

    if (existing) {
        checkSnapshot(buildEntryMap(existing.entries), expected);
    }

    let snapshot = expected;

    if (!existing && input.type === "MANIFEST_PATCH") {
        const base = manifestList.find(
            (row) => row.id === input.baseManifestId,
        );

        if (!base) {
            throw new Error("BASE_MANIFEST_NOT_FOUND");
        }

        snapshot = applyManifestPatch(base.entries, input.changes);
        checkSnapshot(snapshot, expected);
    }

    await verifyManifestFiles(tx, snapshot, signal);

    if (!existing) {
        await tx.resourceManifest.create({ data: { id: manifestId } });

        if (snapshot.size) {
            await tx.resourceEntry.createMany({
                data: [...snapshot].map(([path, fileId]) => ({
                    manifestId,
                    path,
                    fileId,
                })),
            });
        }
    }

    return { manifestId, entryCount: snapshot.size };
}

export const handleManifestOperation: ImportOperationHandler = async ({
    tx,
    operation,
    executionId,
    plan,
    signal,
}) => {
    const { input } = operation;

    if (
        input.type !== "MANIFEST_CREATE" &&
        input.type !== "MANIFEST_REUSE" &&
        input.type !== "MANIFEST_PATCH"
    ) {
        throw new Error("INVALID_MANIFEST_OPERATION");
    }

    await requireSavedFiles(tx, executionId, plan);

    await tx.$executeRaw`SAVEPOINT import_manifest`;

    try {
        return await saveManifest(tx, input, signal);
    } catch (error) {
        await tx.$executeRaw`ROLLBACK TO SAVEPOINT import_manifest`;

        if (error instanceof Error && /^[A-Z_]+$/.test(error.message)) {
            throw error;
        }

        throw new Error("MANIFEST_OPERATION_FAILED", { cause: error });
    }
};
