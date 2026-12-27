import { prisma } from "#app/infrastructure/database/prisma.js";
import { resolveEquivalentConceptIdList } from "#app/modules/ontology/ontology-equivalence/read/read.service.js";

import type { ListConceptQuery } from "./list-concept.schema.js";

export async function findConceptList(query: ListConceptQuery) {
    const filter = {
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

    const where =
        query.includeEquivalent && query.search
            ? {
                  ...(query.showDeleted ? {} : { deletedAt: null }),
                  id: {
                      in: await resolveEquivalentConceptIdList(
                          (
                              await prisma.concept.findMany({
                                  where: filter,
                                  select: { id: true },
                              })
                          ).map((item) => item.id),
                      ),
                  },
              }
            : filter;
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
