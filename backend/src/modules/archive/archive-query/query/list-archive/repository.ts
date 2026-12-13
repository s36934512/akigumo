import { prisma } from "#app/infrastructure/database/prisma.js";

export async function findArchiveByIdList(idList: string[]) {
    if (idList.length === 0) {
        return [];
    }

    return prisma.archive.findMany({
        where: {
            id: {
                in: idList,
            },
        },
    });
}
