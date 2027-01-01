import { prisma } from "#app/infrastructure/database/prisma.js";

export interface FileMetadata {
    originalName: string | null;
    physicalPath: string;
    mimeType: string;
}

export async function getFileMetadata(
    fileId: string,
): Promise<FileMetadata | undefined> {
    const file = await prisma.file.findUnique({
        where: {
            id: fileId,
            storageStatus: "AVAILABLE",
        },
        select: {
            physicalPath: true,
            mimeType: true,
            provenanceList: {
                select: {
                    originalPath: true,
                },
                orderBy: [{ createdAt: "asc" }, { id: "asc" }],
                take: 1,
            },
        },
    });

    if (!file?.physicalPath) {
        return undefined;
    }

    const originalPath = file.provenanceList[0]?.originalPath;

    return {
        originalName: originalPath?.split(/[/\\]/).at(-1) || null,
        physicalPath: file.physicalPath,
        mimeType: file.mimeType ?? "application/octet-stream",
    };
}
