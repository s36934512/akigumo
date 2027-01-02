import crypto from "node:crypto";
import { pipeline } from "node:stream/promises";
import fs from "fs-extra";

export async function calculateChecksum(
    filePath: string,
    signal?: AbortSignal,
): Promise<string> {
    const hash = crypto.createHash("sha256");
    await pipeline(fs.createReadStream(filePath), hash, { signal });
    return hash.digest("hex");
}
import sharp from "sharp";
import type { Prisma } from "#app/generated/prisma/client.js";
export async function analyzeMetadata(
    physicalPath: string,
    mimeType: string | null,
): Promise<Prisma.JsonObject | null> {
    if (!mimeType?.startsWith("image/")) {
        return null;
    }

    try {
        const metadata = await sharp(physicalPath).metadata();

        return {
            width: metadata.width,
            height: metadata.height,
            format: metadata.format,
            space: metadata.space,
            channels: metadata.channels,
            depth: metadata.depth,
            density: metadata.density,
            hasAlpha: metadata.hasAlpha,
            orientation: metadata.orientation,
        };
    } catch {
        return null;
    }
}
