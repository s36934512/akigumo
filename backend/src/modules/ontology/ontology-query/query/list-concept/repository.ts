import { prisma } from "#app/infrastructure/database/prisma.js";

import type { ListConceptQuery } from "./schema.js";

export async function findConceptList(query: ListConceptQuery) {
    const where = {
        ...(query.showDeleted
            ? {}
            : {
                  deletedAt: null,
              }),
        ...(query.search && {
            name: {
                contains: query.search,
                mode: "insensitive" as const,
            },
        }),
    };

    const orderBy = query.sort.map((item) => ({
        [item.field]: item.direction,
    }));

    const [conceptList, total] = await prisma.$transaction([
        prisma.concept.findMany({
            where,
            orderBy: [...orderBy, { id: "asc" }],
            skip: (query.page - 1) * query.pageSize,
            take: query.pageSize,
        }),
        prisma.concept.count({ where }),
    ]);

    return {
        conceptList,
        total,
    };
}
