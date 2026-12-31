import { prisma } from "#app/infrastructure/database/prisma.js";

export async function findEntityStateByIdList(idList: string[]) {
    if (idList.length === 0) {
        return [];
    }

    return prisma.entityState.findMany({
        select: {
            id: true,
            name: true,
            description: true,
            metadata: true,
            createdAt: true,
        },
        where: {
            id: { in: idList },
        },
    });
}
