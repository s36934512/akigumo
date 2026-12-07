import { z } from "zod";

import { cacheService } from "#app/infrastructure/cache/index.js";
import { prisma } from "#app/infrastructure/database/prisma.js";

const FILE_META_CACHE_TTL = 60 * 60 * 1000;

const FileMetaSchema = z.object({
    originalName: z.string().nullable(),
    physicalPath: z.string().nullable(),
    systemName: z.string().nullable(),
    mimeType: z.string(),
});

type FileMeta = z.infer<typeof FileMetaSchema>;

export class FileNotFoundError extends Error {
    constructor(fileId: string) {
        super(`File not found: ${fileId}`);
        this.name = "FileNotFoundError";
    }
}

export async function getFileMetadata(fileId: string) {
    return cacheService.getOrSet<FileMeta>(
        {
            module: "File",
            key: fileId,
            ttl: FILE_META_CACHE_TTL,
        },
        async () => {
            const file = await prisma.file.findUnique({
                where: {
                    id: fileId,
                },
                select: {
                    originalName: true,
                    physicalPath: true,
                    systemName: true,
                    mimeType: true,
                },
            });

            if (!file) throw new FileNotFoundError(fileId);

            return {
                originalName: file.originalName,
                physicalPath: file.physicalPath,
                systemName: file.systemName,
                mimeType: file.mimeType ?? "application/octet-stream",
            };
        },
    );
}
