import { lstat, open } from "node:fs/promises";
import { fileTypeFromBuffer } from "file-type";

import { ext } from "#app/infrastructure/storage/paths.js";

import {
    analyzeMetadata,
    calculateChecksum,
} from "#app/modules/archive/archive-integration/index.js";

const signatureBytes = 8192;

export type StagedFile = { physicalPath: string; name: string; size: bigint };
export async function analyzeStagedFile(
    { physicalPath, name, size: expected }: StagedFile,
    signal: AbortSignal,
) {
    signal.throwIfAborted();

    const file = await open(physicalPath, "r");
    const header = Buffer.alloc(signatureBytes);

    let length: number;

    try {
        length = (await file.read(header)).bytesRead;
    } finally {
        await file.close();
    }

    const signature = header.subarray(0, length);
    const format = await fileTypeFromBuffer(signature).catch(() => undefined);
    const zip =
        length >= 4 &&
        [0x04034b50, 0x06054b50].includes(signature.readUInt32LE());
    const extensionCode = format?.ext ?? (zip ? "zip" : ext(name) || null);
    const mimeType = format?.mime ?? (zip ? "application/zip" : null);
    const checksum = await calculateChecksum(physicalPath, signal);
    const metadata = await analyzeMetadata(physicalPath, mimeType);
    const info = await lstat(physicalPath, { bigint: true });

    if (!info.isFile() || info.size !== expected) {
        throw new Error("檔案類型或大小已變更");
    }

    signal.throwIfAborted();

    return {
        checksum,
        extensionCode,
        mimeType,
        metadata: metadata ?? undefined,
    };
}

export type FileAnalysis = Awaited<ReturnType<typeof analyzeStagedFile>>;
