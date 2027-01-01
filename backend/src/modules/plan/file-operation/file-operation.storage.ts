import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { link, lstat, mkdir, open, unlink } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { Transform, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";

import { STORAGE_ORIGINALS } from "#app/infrastructure/storage/paths.js";
import type { OpenStagingContent } from "#app/modules/staging/index.js";

type ContentIdentity = {
    checksum: string;
    size: bigint;
};

const storageRoot = resolve(STORAGE_ORIGINALS);

export function getOriginalPath(fileId: string) {
    if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            fileId,
        )
    ) {
        throw new Error("INVALID_FILE_ID");
    }

    return join(storageRoot, fileId, "original");
}

function hasCode(error: unknown, code: string) {
    return error instanceof Error && "code" in error && error.code === code;
}

function isSameContent(actual: ContentIdentity, expected: ContentIdentity) {
    return (
        actual.checksum === expected.checksum && actual.size === expected.size
    );
}

function createContentVerifier() {
    const hash = createHash("sha256");
    let size = 0n;

    return {
        update(chunk: Buffer) {
            hash.update(chunk);
            size += BigInt(chunk.length);
        },

        finish(): ContentIdentity {
            return {
                checksum: hash.digest("hex"),
                size,
            };
        },
    };
}

async function calculateContentIdentity(
    content: NodeJS.ReadableStream,
    signal: AbortSignal,
): Promise<ContentIdentity> {
    const verifier = createContentVerifier();

    const sink = new Writable({
        write(chunk: Buffer, _encoding, callback) {
            verifier.update(chunk);
            callback();
        },
    });

    await pipeline(content, sink, { signal });

    signal.throwIfAborted();

    return verifier.finish();
}

// Reject symbolic links in storage directories.
// The storage root must be controlled by the application.
async function checkDirectory(root: string, path: string, create: boolean) {
    const relativePath = relative(root, path);

    if (
        path !== resolve(path) ||
        !relativePath ||
        relativePath === ".." ||
        relativePath.startsWith(`..${sep}`) ||
        isAbsolute(relativePath)
    ) {
        throw new Error("INVALID_STORAGE_PATH");
    }

    const partList = relativePath.split(sep).slice(0, -1);

    let directory = root;

    if (create) {
        await mkdir(root, { recursive: true });
    }

    for (const part of partList) {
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
    signal.throwIfAborted();

    const info = await lstat(path, { bigint: true });

    if (!info.isFile() || info.size !== expected.size) {
        return false;
    }

    const actual = await calculateContentIdentity(
        createReadStream(path),
        signal,
    );

    return isSameContent(actual, expected);
}

async function removePartial(path: string) {
    try {
        await unlink(path);
    } catch (error) {
        if (!hasCode(error, "ENOENT")) {
            throw error;
        }
    }
}

export async function verifyStagedContent(
    openContent: OpenStagingContent,
    expected: ContentIdentity,
    signal: AbortSignal,
) {
    signal.throwIfAborted();

    const actual = await calculateContentIdentity(await openContent(), signal);

    if (!isSameContent(actual, expected)) {
        throw new Error("STAGED_CONTENT_MISMATCH");
    }
}

export async function requireAvailableContent(
    path: string,
    expected: ContentIdentity,
    signal: AbortSignal,
) {
    signal.throwIfAborted();

    try {
        await checkDirectory(storageRoot, path, false);

        const available = await matchesContent(path, expected, signal);

        signal.throwIfAborted();

        if (available) {
            return;
        }
    } catch {
        signal.throwIfAborted();
    }

    throw new Error("FILE_STORAGE_CONFLICT");
}

export async function publishOriginal(
    openContent: OpenStagingContent,
    target: string,
    expected: ContentIdentity,
    signal: AbortSignal,
) {
    signal.throwIfAborted();

    await checkDirectory(storageRoot, target, true);

    let exists = false;

    try {
        // A previous attempt may have published before
        // its SQL transaction rolled back.
        if (!(await matchesContent(target, expected, signal))) {
            throw new Error("FILE_STORAGE_CONFLICT");
        }

        exists = true;
    } catch (error) {
        signal.throwIfAborted();

        if (!hasCode(error, "ENOENT")) {
            throw error;
        }
    }

    if (exists) {
        await verifyStagedContent(openContent, expected, signal);

        return;
    }

    signal.throwIfAborted();

    const partial = join(dirname(target), `.${randomUUID()}.part`);

    const handle = await open(partial, "wx", 0o600);

    try {
        const verifier = createContentVerifier();

        const transform = new Transform({
            transform(chunk: Buffer, _encoding, callback) {
                verifier.update(chunk);
                callback(null, chunk);
            },
        });

        await pipeline(
            await openContent(),
            transform,
            handle.createWriteStream(),
            { signal },
        );

        signal.throwIfAborted();

        if (!isSameContent(verifier.finish(), expected)) {
            throw new Error("STAGED_CONTENT_MISMATCH");
        }

        // Verify the stored bytes independently before
        // making them visible.
        if (!(await matchesContent(partial, expected, signal))) {
            throw new Error("COPY_CONTENT_MISMATCH");
        }

        signal.throwIfAborted();

        try {
            await link(partial, target);
        } catch (error) {
            signal.throwIfAborted();

            if (!hasCode(error, "EEXIST")) {
                throw error;
            }

            await requireAvailableContent(target, expected, signal);
        }
    } finally {
        try {
            await handle.close();
        } catch (error) {
            console.error("Failed to close partial file", error);
        }

        try {
            await removePartial(partial);
        } catch (error) {
            console.error("Failed to remove partial file", error);
        }
    }
}
