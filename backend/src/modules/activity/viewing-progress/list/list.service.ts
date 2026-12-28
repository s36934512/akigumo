import type { z } from "zod";
import { prisma } from "#app/infrastructure/database/prisma.js";
import type { PageSchema, ProgressPageSchema } from "../../activity.schema.js";
import { describeActivityList } from "../../shared/activity-page.service.js";

export async function listProgress({
    offset,
    limit,
    archiveId,
}: z.output<typeof PageSchema>) {
    const itemList: z.output<typeof ProgressPageSchema>["itemList"] = [];
    // The offset counts raw rows, including placements skipped while in trash.
    let skip = offset;
    while (true) {
        const rowList = await prisma.viewingProgress.findMany({
            where: { archiveId },
            orderBy: [{ lastViewedAt: "desc" }, { archiveId: "desc" }],
            skip,
            take: limit + 1,
        });
        for (const item of await describeActivityList(rowList)) {
            if (item.available) {
                if (itemList.length === limit)
                    return { itemList, nextOffset: skip };
                itemList.push(item);
            }
            skip++;
        }
        if (rowList.length <= limit) return { itemList, nextOffset: null };
    }
}
