import { createHash } from "node:crypto";
import { type BigIntStats, constants, type ReadStream } from "node:fs";
import { link, lstat, mkdir, open, readdir, rm } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { pipeline } from "node:stream/promises";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import type { PrismaTypes } from "#app/infrastructure/database/prisma.js";
import {
    TMP,
    TMP_EXTRACTION,
    TMP_STAGING,
    TMP_TRANSFERS,
} from "#app/infrastructure/storage/paths.js";

import {
    lockStagingItems,
    lockStagingSession,
} from "./staging-protection.service.js";

const identifier = z.uuid().toLowerCase();

function stagingDirectory(sessionId: string) {
    return join(TMP_STAGING, identifier.parse(sessionId));
}

export function stagingItemPath(sessionId: string, itemId: string) {
    return join(stagingDirectory(sessionId), identifier.parse(itemId));
}

export interface ExtractionWorkspace {
    derivationId: string;
    workspaceId: string;
}

function extractionDirectory(
    sessionId: string,
    workspace: ExtractionWorkspace,
) {
    return join(
        TMP_EXTRACTION,
        identifier.parse(sessionId),
        identifier.parse(workspace.derivationId),
        identifier.parse(workspace.workspaceId),
    );
}

function hasCode(error: unknown, code: string) {
    return error instanceof Error && "code" in error && error.code === code;
}

// TMP is the configured trust boundary. Reject links in every directory below it.
async function checkDirectory(path: string, create: boolean) {
    let directory = TMP;

    for (const part of relative(TMP, path).split(sep)) {
        if (!part || part === "..") {
            throw new Error("INVALID_TEMPORARY_PATH");
        }

        directory = join(directory, part);

        if (create) {
            try {
                await mkdir(directory, { mode: 0o700 });
            } catch (error) {
                if (!hasCode(error, "EEXIST")) {
                    throw error;
                }
            }
        }

        if (!(await lstat(directory)).isDirectory()) {
            throw new Error("INVALID_TEMPORARY_DIRECTORY");
        }
    }
}

async function hasDirectory(directory: string) {
    try {
        await checkDirectory(directory, false);

        return true;
    } catch (error) {
        if (hasCode(error, "ENOENT")) {
            return false;
        }

        throw error;
    }
}

export async function listStagingStorageSessions() {
    const sessionSet = new Set<string>();

    for (const root of [TMP_STAGING, TMP_EXTRACTION]) {
        if (!(await hasDirectory(root))) {
            continue;
        }

        for (const entry of await readdir(root, { withFileTypes: true })) {
            if (
                entry.isDirectory() &&
                identifier.safeParse(entry.name).success &&
                entry.name === entry.name.toLowerCase()
            ) {
                sessionSet.add(entry.name);
            }
        }
    }

    return sessionSet;
}

export async function listStagingFiles(sessionId: string) {
    const directory = stagingDirectory(sessionId);

    if (!(await hasDirectory(directory))) {
        return [];
    }

    const entryList = await readdir(directory, { withFileTypes: true });
    return entryList
        .filter(
            (entry) =>
                entry.isFile() &&
                identifier.safeParse(entry.name).success &&
                entry.name === entry.name.toLowerCase(),
        )
        .map((entry) => entry.name);
}

export async function removeExtractionContent(
    sessionId: string,
    derivationId?: string,
) {
    const root = join(TMP_EXTRACTION, identifier.parse(sessionId));
    const path = derivationId
        ? join(root, identifier.parse(derivationId))
        : root;

    if (await hasDirectory(path)) {
        await rm(path, { recursive: true, force: true });
    }
}

export async function removeStagingContent(sessionId: string, itemId?: string) {
    const directory = stagingDirectory(sessionId);
    if (itemId !== undefined) {
        if (await hasDirectory(directory)) {
            await rm(stagingItemPath(sessionId, itemId), { force: true });
        }

        return;
    }

    if (await hasDirectory(directory)) {
        await rm(directory, { recursive: true, force: true });
    }

    await removeExtractionContent(sessionId);
}

async function removeMatchingLink(sourcePath: string, targetPath: string) {
    try {
        const source = await lstat(sourcePath, { bigint: true });
        const target = await lstat(targetPath, { bigint: true });

        if (sameFile(source, target)) {
            await rm(targetPath);
        }
    } catch (error) {
        if (!hasCode(error, "ENOENT")) {
            throw error;
        }
    }
}

export async function discardTransferLink(
    sessionId: string,
    itemId: string,
    sourceFileId: string,
) {
    if (!(await hasDirectory(stagingDirectory(sessionId)))) {
        return;
    }

    if (!(await hasDirectory(TMP_TRANSFERS))) {
        return;
    }

    await removeMatchingLink(
        join(TMP_TRANSFERS, z.uuidv4().toLowerCase().parse(sourceFileId)),
        stagingItemPath(sessionId, itemId),
    );
}

export async function verifyStagingFile(
    sessionId: string,
    itemId: string,
    physicalPath: string | null,
    size: bigint | null,
) {
    if (
        size === null ||
        size < 0n ||
        physicalPath !== stagingItemPath(sessionId, itemId)
    ) {
        throw new Error("INVALID_STAGING_CONTENT");
    }

    await checkDirectory(stagingDirectory(sessionId), false);

    const info = await lstat(physicalPath, { bigint: true });

    if (
        !info.isFile() ||
        info.size !== size ||
        info.nlink > 2n ||
        (info.mode & 0o222n) !== 0n
    ) {
        throw new Error("INVALID_STAGING_FILE");
    }

    return { physicalPath, size };
}

export async function verifyDeliveryLink(
    sessionId: string,
    itemId: string,
    source: ContentSource,
    item: {
        physicalPath: string | null;
        size: bigint | null;
        checksum: string | null;
    },
) {
    const sourcePath =
        "sourceFileId" in source
            ? join(TMP_TRANSFERS, z.uuidv4().parse(source.sourceFileId))
            : join(
                  extractionDirectory(sessionId, source),
                  identifier.parse(itemId),
              );

    try {
        await verifyStagingFile(
            sessionId,
            itemId,
            item.physicalPath,
            item.size,
        );
    } catch (error) {
        if (!hasCode(error, "ENOENT") || item.size === null) {
            throw error;
        }

        await ensureStagingLink(
            { sessionId, itemId, sourcePath, size: item.size },
            source,
            false,
            { checksum: item.checksum },
        );

        return;
    }

    // After a partial discard the staging file may already be the only link.
    if ("sourceFileId" in source && (await hasDirectory(TMP_TRANSFERS))) {
        try {
            await lstat(sourcePath);
        } catch (error) {
            if (hasCode(error, "ENOENT")) {
                return;
            }

            throw error;
        }

        if (item.size === null) {
            throw new Error("INVALID_STAGING_CONTENT");
        }

        await ensureStagingLink(
            { sessionId, itemId, sourcePath, size: item.size },
            source,
            true,
        );
    }
}

export type OpenStagingContent = () => Promise<ReadStream>;

export async function openStagingContent(
    sessionId: string,
    itemId: string,
    physicalPath: string | null,
    size: bigint | null,
) {
    const verified = await verifyStagingFile(
        sessionId,
        itemId,
        physicalPath,
        size,
    );
    const handle = await open(
        verified.physicalPath,
        constants.O_RDONLY | constants.O_NOFOLLOW,
    );

    try {
        const file = await handle.stat({ bigint: true });
        const current = await lstat(verified.physicalPath, { bigint: true });

        if (
            !sameFile(file, current) ||
            file.size !== verified.size ||
            file.nlink > 2n ||
            (file.mode & 0o222n) !== 0n
        ) {
            throw new Error("STAGING_SOURCE_CHANGED");
        }

        return handle.createReadStream();
    } catch (error) {
        await handle.close();
        throw error;
    }
}

type ContentSource = { sourceFileId: string } | ExtractionWorkspace;

export interface ItemContent {
    sessionId: string;
    itemId: string;
    sourcePath: string;
    size: bigint;
}

function sameFile(a: BigIntStats, b: BigIntStats) {
    return (
        a.isFile() &&
        b.isFile() &&
        a.dev === b.dev &&
        a.ino === b.ino &&
        a.size === b.size
    );
}

export async function ensureStagingLink(
    { sessionId, itemId, sourcePath, size }: ItemContent,
    source: ContentSource,
    published: boolean,
    recovery?: { checksum: string | null },
) {
    const directory =
        "sourceFileId" in source
            ? TMP_TRANSFERS
            : extractionDirectory(sessionId, source);
    const sourceId =
        "sourceFileId" in source
            ? z.uuidv4().toLowerCase().parse(source.sourceFileId)
            : identifier.parse(itemId);

    if (sourcePath !== join(directory, sourceId) || size < 0n) {
        throw new HTTPException(409, { message: "無效的暫存來源" });
    }

    await checkDirectory(directory, false);

    const initial = await lstat(sourcePath, { bigint: true });

    if (!initial.isFile() || initial.size !== size) {
        throw new HTTPException(409, { message: "來源檔案類型或大小不符" });
    }

    const physicalPath = stagingItemPath(sessionId, itemId);

    await checkDirectory(stagingDirectory(sessionId), !published);

    const handle = await open(
        sourcePath,
        constants.O_RDONLY | constants.O_NOFOLLOW,
    );

    try {
        const file = await handle.stat({ bigint: true });

        if (!sameFile(file, initial)) {
            throw new Error("STAGING_SOURCE_CHANGED");
        }

        if (recovery) {
            if (file.nlink !== 1n || (file.mode & 0o222n) !== 0n) {
                throw new Error("INVALID_RECOVERY_SOURCE");
            }

            if (recovery.checksum) {
                const hash = createHash("sha256");

                await pipeline(
                    handle.createReadStream({ autoClose: false }),
                    hash,
                );

                if (hash.digest("hex") !== recovery.checksum) {
                    throw new Error("RECOVERY_CHECKSUM_MISMATCH");
                }
            }
        }

        if (!published && file.nlink === 1n) {
            try {
                await link(sourcePath, physicalPath);
            } catch (error) {
                if (!hasCode(error, "EEXIST")) {
                    throw error;
                }
            }
        }

        // A retry may reuse only the exact inode linked by the first attempt.
        const target = await lstat(physicalPath, { bigint: true });

        if (!sameFile(file, target) || target.nlink !== 2n) {
            throw new HTTPException(409, { message: "暫存檔案硬連結衝突" });
        }

        if (!published && (target.mode & 0o222n) !== 0n) {
            await handle.chmod(0o400);
        }

        const current = await lstat(sourcePath, { bigint: true });
        const sealed = await lstat(physicalPath, { bigint: true });

        if (
            !sameFile(file, current) ||
            !sameFile(file, sealed) ||
            sealed.nlink !== 2n ||
            (sealed.mode & 0o222n) !== 0n
        ) {
            throw new Error("STAGING_LINK_CHANGED");
        }

        return physicalPath;
    } finally {
        await handle.close();
    }
}

export async function createExtractionDirectory(
    sessionId: string,
    workspace: ExtractionWorkspace,
) {
    const directory = extractionDirectory(sessionId, workspace);

    await checkDirectory(directory, true);

    return directory;
}

export async function cleanExtractionAttempt(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
    workspace: ExtractionWorkspace,
) {
    await lockStagingSession(tx, sessionId);

    const directory = extractionDirectory(sessionId, workspace);

    if (!(await hasDirectory(directory))) {
        return;
    }

    const itemIdList = (await readdir(directory)).filter(
        (id) => identifier.safeParse(id).success,
    );

    if (itemIdList.length) {
        await lockStagingItems(tx, sessionId, itemIdList);
        // A lost commit acknowledgement must never remove published content.
        const savedList = await tx.stagingItem.findMany({
            where: {
                sessionId,
                id: { in: itemIdList },
            },
            select: {
                id: true,
                derivationId: true,
                status: true,
                cleanedAt: true,
                physicalPath: true,
                size: true,
                checksum: true,
            },
        });

        for (const item of savedList) {
            if (
                item.derivationId === workspace.derivationId &&
                item.status === "READY" &&
                !item.cleanedAt &&
                item.physicalPath
            ) {
                await verifyDeliveryLink(sessionId, item.id, workspace, item);
            }
        }

        const canUnlink = await hasDirectory(stagingDirectory(sessionId));

        const savedSet = new Set(savedList.map((item) => item.id));

        for (const itemId of itemIdList) {
            if (!canUnlink || savedSet.has(itemId.toLowerCase())) {
                continue;
            }

            await removeMatchingLink(
                join(directory, itemId),
                stagingItemPath(sessionId, itemId),
            );
        }
    }

    await rm(directory, { recursive: true, force: true });
}

export async function sweepExtractionWorkspaces(
    tx: PrismaTypes.TransactionClient,
    sessionId: string,
) {
    const root = join(TMP_EXTRACTION, identifier.parse(sessionId));

    if (!(await hasDirectory(root))) {
        return;
    }

    for (const derivationId of await readdir(root)) {
        if (!identifier.safeParse(derivationId).success) {
            continue;
        }

        const directory = join(root, derivationId);

        if (!(await hasDirectory(directory))) {
            continue;
        }

        for (const workspaceId of await readdir(directory)) {
            if (identifier.safeParse(workspaceId).success) {
                await cleanExtractionAttempt(tx, sessionId, {
                    derivationId,
                    workspaceId,
                });
            }
        }
    }

    await removeExtractionContent(sessionId);
}
