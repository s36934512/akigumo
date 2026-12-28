import type { z } from "zod";
import { prisma } from "#app/infrastructure/database/prisma.js";
import type { ImpressionQuerySchema } from "../../activity.schema.js";
import { getHistoryPage } from "../../shared/activity-page.service.js";

export async function listImpression({
    archiveId,
    source,
    offset,
    limit,
}: z.output<typeof ImpressionQuerySchema>) {
    const rowList = await prisma.archiveImpression.findMany({
        where: { archiveId, source },
        orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
        skip: offset,
        take: limit + 1,
    });
    return getHistoryPage(rowList, offset, limit);
}
