import { prisma } from "#app/infrastructure/database/prisma.js";

export async function findEntityStateByIdList(stateIdList: string[]) {
    if (stateIdList.length === 0) {
        return [];
    }

    return prisma.entityState.findMany({
        where: {
            id: {
                in: stateIdList,
            },
        },
        select: {
            id: true,
            name: true,
            description: true,
            metadata: true,
            createdAt: true,
        },
    });
}
