import { randomUUID } from "node:crypto";
import { link, lstat, mkdir, open, unlink } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { pipeline } from "node:stream/promises";

import { STORAGE_ORIGINALS } from "#app/infrastructure/storage/paths.js";
import { calculateChecksum } from "#app/modules/archive/archive-integration/index.js";
import type { OpenStagingContent } from "#app/modules/staging/index.js";

type ContentIdentity = { checksum: string; size: bigint };

export function getOriginalPath(fileId: string) {
    return join(STORAGE_ORIGINALS, fileId, "original");
}

function hasCode(error: unknown, code: string) {
    return error instanceof Error && "code" in error && error.code === code;
}

// The configured root is trusted. Do not follow links below it, including on restore.
async function checkDirectory(root: string, path: string, create: boolean) {
    if (path !== resolve(path) || !path.startsWith(root + sep)) {
        throw new Error("INVALID_STORAGE_PATH");
    }

    const parts = relative(root, path).split(sep).slice(0, -1);
    let directory = root;

    if (create) {
        await mkdir(root, { recursive: true });
    }

    for (const part of parts) {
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
            throw new Error("INVALID_STORAGE_DIRECTORY");
        }
    }
}

async function matchesContent(
    path: string,
    expected: ContentIdentity,
    signal: AbortSignal,
) {
    const info = await lstat(path, { bigint: true });

    return (
        info.isFile() &&
        info.size === expected.size &&
        (await calculateChecksum(path, signal)) === expected.checksum
    );
}

export async function verifyStagedContent(
    openContent: OpenStagingContent,
    expected: ContentIdentity,
    signal: AbortSignal,
) {
    if (
        (await calculateChecksum(await openContent(), signal)) !==
        expected.checksum
    ) {
        throw new Error("STAGED_CONTENT_MISMATCH");
    }
}

export async function requireAvailableContent(
    path: string,
    expected: ContentIdentity,
    signal: AbortSignal,
) {
    try {
        await checkDirectory(STORAGE_ORIGINALS, path, false);

        if (await matchesContent(path, expected, signal)) {
            return;
        }
    } catch {
        // A missing or unreadable file is a conflict. Do not expose physical paths.
    }

    throw new Error("FILE_STORAGE_CONFLICT");
}

export async function publishOriginal(
    openContent: OpenStagingContent,
    target: string,
    expected: ContentIdentity,
    signal: AbortSignal,
) {
    await checkDirectory(STORAGE_ORIGINALS, target, true);

    try {
        // A previous attempt may have published before its SQL transaction rolled back.
        if (await matchesContent(target, expected, signal)) {
            return;
        }

        throw new Error("FILE_STORAGE_CONFLICT");
    } catch (error) {
        if (!hasCode(error, "ENOENT")) {
            throw error;
        }
    }

    const partial = join(dirname(target), `.${randomUUID()}.part`);
    const handle = await open(partial, "wx", 0o600);

    try {
        await pipeline(await openContent(), handle.createWriteStream(), {
            signal,
        });

        if (!(await matchesContent(partial, expected, signal))) {
            throw new Error("COPY_CONTENT_MISMATCH");
        }

        try {
            signal.throwIfAborted();
            await link(partial, target);
        } catch (error) {
            if (!hasCode(error, "EEXIST")) {
                throw error;
            }
            await requireAvailableContent(target, expected, signal);
        }
    } finally {
        await handle.close();
        await unlink(partial);
    }
}
