import path from "node:path";
import sharp from "sharp";
import { v5 } from "uuid";

import { prisma } from "#app/infrastructure/database/prisma.js";
import * as Paths from "#app/infrastructure/storage/paths.js";
import { NonRetryableError } from "#app/kernel/index.js";

import { calculateChecksum } from "../dispatch/dispatch.checksum.js";

export async function convertToWebp(fileDir: string) {
    const sourcePath = Paths.concat(fileDir, "original");
    const targetPath = Paths.concat(fileDir, "compressed.webp");

    const info = await sharp(sourcePath, {
        animated: true,
    })
        .webp()
        .toFile(targetPath);
    const checksum = await calculateChecksum(targetPath);

    return {
        size: BigInt(info.size),
        checksum,
        width: info.width,
        height: info.height,
    };
}

export async function transcodeImageToWebp(fileId: string) {
    const file = await prisma.file.findUnique({
        where: {
            id: fileId,
        },
    });

    if (!file?.physicalPath) {
        throw new NonRetryableError(`File not found: ${fileId}`);
    }

    const id = v5("webp", fileId);
    const previous = await prisma.file.findUnique({ where: { id } });
    if (previous) {
        if (
            previous.createdByWorkflowId !== fileId ||
            previous.systemName !== "compressed.webp"
        )
            throw new NonRetryableError("Invalid derived file");
        return { fileId: id };
    }
    const processDir = path.dirname(file.physicalPath);
    const result = await convertToWebp(processDir);

    const compressed = await prisma.file.create({
        data: {
            createdByWorkflowId: fileId,
            id,
            systemName: "compressed.webp",
            physicalPath: Paths.concat(processDir, "compressed.webp"),
            size: result.size,
            checksum: result.checksum,
            isOriginal: false,
            extensionCode: "webp",
            metadata: {
                width: result.width,
                height: result.height,
            },
        },
    });

    return {
        fileId: compressed.id,
    };
}
