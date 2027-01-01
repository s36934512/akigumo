import { constants } from "node:fs";
import { type FileHandle, open } from "node:fs/promises";

import type { Context } from "hono";
import { stream } from "hono/streaming";

interface ByteRange {
    start: number;
    end: number;
}

function parseByteRange(
    rangeHeader: string,
    fileSize: number,
): ByteRange | null | undefined {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader);

    if (!match) {
        return undefined;
    }

    const [, startValue, endValue] = match;

    if (!startValue && !endValue) {
        return undefined;
    }

    const size = BigInt(fileSize);

    if (!startValue) {
        const suffixLength = BigInt(endValue);

        if (suffixLength === 0n || size === 0n) {
            return null;
        }

        return {
            start: Number(suffixLength >= size ? 0n : size - suffixLength),
            end: fileSize - 1,
        };
    }

    const start = BigInt(startValue);
    const requestedEnd = endValue ? BigInt(endValue) : undefined;

    if (requestedEnd !== undefined && start > requestedEnd) {
        return undefined;
    }

    if (start >= size) {
        return null;
    }

    const end =
        requestedEnd === undefined || requestedEnd >= size
            ? size - 1n
            : requestedEnd;

    return {
        start: Number(start),
        end: Number(end),
    };
}

function isIfRangeValid(
    ifRangeHeader: string | undefined,
    lastModified: Date,
): boolean {
    if (ifRangeHeader === undefined) {
        return true;
    }

    // Currently supports HTTP-date validators only.
    const timestamp = Date.parse(ifRangeHeader);

    if (!Number.isFinite(timestamp)) {
        return false;
    }

    return (
        Math.floor(lastModified.getTime() / 1000) ===
        Math.floor(timestamp / 1000)
    );
}

function isFileNotAccessible(error: unknown): boolean {
    if (!(error instanceof Error) || !("code" in error)) {
        return false;
    }

    return (
        error.code === "ENOENT" ||
        error.code === "ENOTDIR" ||
        error.code === "ELOOP"
    );
}

async function openFile(filePath: string): Promise<FileHandle | undefined> {
    try {
        return await open(
            filePath,
            constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
        );
    } catch (error) {
        if (isFileNotAccessible(error)) {
            return undefined;
        }

        throw error;
    }
}

export async function streamFile(
    c: Context,
    filePath: string,
    rangeHeader?: string,
    ifRangeHeader?: string,
) {
    const handle = await openFile(filePath);

    if (!handle) {
        return c.json({ error: "File not accessible" }, 404);
    }

    let streaming = false;

    try {
        const stat = await handle.stat();

        if (!stat.isFile()) {
            return c.json({ error: "File not accessible" }, 404);
        }

        const { size, mtime } = stat;

        if (!Number.isSafeInteger(size) || size < 0) {
            throw new Error("Unsupported file size");
        }

        c.header("Accept-Ranges", "bytes");
        c.header("Last-Modified", mtime.toUTCString());

        const range =
            rangeHeader !== undefined && isIfRangeValid(ifRangeHeader, mtime)
                ? parseByteRange(rangeHeader, size)
                : undefined;

        if (range === null) {
            c.header("Content-Range", `bytes */${size}`);

            return c.body(null, 416);
        }

        const start = range?.start ?? 0;
        const end = range?.end ?? size - 1;
        const contentLength = size === 0 ? 0 : end - start + 1;

        c.header("Content-Length", String(contentLength));

        if (range) {
            c.status(206);
            c.header("Content-Range", `bytes ${start}-${end}/${size}`);
        }

        if (contentLength === 0) {
            return c.body(null, 200);
        }

        const response = stream(c, async (output) => {
            try {
                const fileStream = handle.createReadStream({
                    start,
                    end,
                    autoClose: false,
                });

                output.onAbort(() => {
                    fileStream.destroy();
                });

                try {
                    if (output.aborted) {
                        return;
                    }

                    for await (const chunk of fileStream) {
                        if (output.aborted) {
                            break;
                        }

                        await output.write(chunk);
                    }
                } finally {
                    fileStream.destroy();
                }
            } finally {
                await handle.close();
            }
        });

        streaming = true;

        return response;
    } finally {
        if (!streaming) {
            await handle.close();
        }
    }
}
