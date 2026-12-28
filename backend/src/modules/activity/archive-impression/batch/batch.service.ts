import type { z } from "zod";
import type { Prisma } from "#app/generated/prisma/client.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import type { ImpressionBatchSchema } from "../../activity.schema.js";

export function recordImpressionBatch({
    eventList,
}: z.output<typeof ImpressionBatchSchema>) {
    return prisma.archiveImpression.createMany({
        data: eventList.map(
            (event) =>
                ({
                    ...event,
                    occurredAt: new Date(event.occurredAt),
                }) satisfies Prisma.ArchiveImpressionCreateManyInput,
        ),
        skipDuplicates: true,
    });
}
