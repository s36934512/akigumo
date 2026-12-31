import { prisma } from "#app/infrastructure/database/prisma.js";
import { uniqueArray } from "#app/utils/array.js";

export async function findFileFormatMap(fileIdList: string[]) {
    if (fileIdList.length === 0) {
        return new Map();
    }

    const fileList = await prisma.file.findMany({
        where: {
            id: { in: uniqueArray(fileIdList) },
        },
        select: {
            id: true,
            mimeType: true,
            extensionCode: true,
        },
    });

    return new Map(fileList.map(({ id, ...format }) => [id, format]));
}
