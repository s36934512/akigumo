import type { z } from "zod";
import { prisma } from "#app/infrastructure/database/prisma.js";
import type { PageSchema } from "../activity.schema.js";
import { getHistoryPage } from "../shared/activity-page.service.js";

export async function listHistory({
    archiveId,
    offset,
    limit,
}: z.output<typeof PageSchema>) {
    const rowList = await prisma.viewingHistory.findMany({
        where: { archiveId },
        orderBy: [{ lastActiveAt: "desc" }, { id: "desc" }],
        skip: offset,
        take: limit + 1,
    });
    return getHistoryPage(rowList, offset, limit);
}
