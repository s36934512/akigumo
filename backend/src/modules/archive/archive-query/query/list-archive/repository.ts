import { prisma } from "#app/infrastructure/database/prisma.js";

export async function findArchiveByIdList(idList: string[], search: string) {
    if (idList.length === 0) {
        return [];
    }

    return prisma.archive.findMany({
        where: {
            id: {
                in: idList,
            },
            ...(search && {
                name: {
                    contains: search,
                    mode: "insensitive",
                },
            }),
        },
        select: {
            id: true,
            name: true,
            type: true,
            publishedDate: true,
            createdAt: true,
            updatedAt: true,
        },
    });
}
