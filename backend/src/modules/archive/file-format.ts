import { prisma } from "#app/infrastructure/database/prisma.js";

// DISPLAY_AS decides which file to describe, including derived images.
export async function findCurrentFileFormatMap(
    structureList: { currentFileId?: string | null }[],
) {
    const fileIdSet = new Set<string>();
    for (const { currentFileId } of structureList) {
        if (currentFileId) fileIdSet.add(currentFileId);
    }
    const fileList = fileIdSet.size
        ? await prisma.file.findMany({
              where: { id: { in: [...fileIdSet] }, deletedAt: null },
              select: { id: true, mimeType: true, extensionCode: true },
          })
        : [];
    return new Map(fileList.map(({ id, ...format }) => [id, format]));
}
