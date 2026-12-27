import { prisma } from "#app/infrastructure/database/prisma.js";

export async function findConcept(conceptIdList: string[]) {
    return prisma.concept.findMany({
        where: {
            id: { in: conceptIdList },
        },
    });
}
