import fs from "fs-extra";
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
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);

    if (!match) {
        return undefined;
    }

    const [, startValue, endValue] = match;

    if (fileSize === 0 || (!startValue && !endValue)) {
        return null;
    }

    let start: number;
    let end: number;

    if (!startValue) {
        const suffixLength = Number(endValue);

        if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) {
            return null;
        }

        start = Math.max(fileSize - suffixLength, 0);
        end = fileSize - 1;
    } else {
        start = Number(startValue);
        end = endValue ? Number(endValue) : fileSize - 1;

        if (
            !Number.isSafeInteger(start) ||
            !Number.isSafeInteger(end) ||
            start > end ||
            start >= fileSize
        ) {
            return null;
        }

        end = Math.min(end, fileSize - 1);
    }

    return { start, end };
}

function isIfRangeValid(
    ifRangeHeader: string | undefined,
    lastModified: Date,
): boolean {
    if (!ifRangeHeader) {
        return true;
    }

    // 目前只支援 HTTP-date 格式，不支援 ETag
    const timestamp = Date.parse(ifRangeHeader);

    if (Number.isNaN(timestamp)) {
        return false;
    }

    return (
        Math.floor(lastModified.getTime() / 1000) <=
        Math.floor(timestamp / 1000)
    );
}

export async function streamFile(
    c: Context,
    filePath: string,
    rangeHeader?: string,
    ifRangeHeader?: string,
) {
    const { size, mtime } = await fs.stat(filePath);

    c.header("Accept-Ranges", "bytes");
    c.header("Last-Modified", mtime.toUTCString());

    const shouldUseRange =
        rangeHeader !== undefined && isIfRangeValid(ifRangeHeader, mtime);

    const range = shouldUseRange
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

    return stream(c, async (stream) => {
        if (contentLength === 0) {
            return;
        }

        const fileStream = fs.createReadStream(filePath, {
            start,
            end,
        });

        stream.onAbort(() => {
            fileStream.destroy();
        });

        for await (const chunk of fileStream) {
            await stream.write(chunk);
        }
    });
}
