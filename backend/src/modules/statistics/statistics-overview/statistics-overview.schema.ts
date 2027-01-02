import { z } from "@hono/zod-openapi";

const ArchiveTypeStatisticSchema = z.object({
    count: z.int().nonnegative(),
});

const MimeTypeStatisticSchema = z.object({
    mimeType: z.string().nullable(),
    count: z.int().nonnegative(),
    size: z.string(),
});

export const StatisticsOverviewSchema = z.object({
    archive: z.object({}),

    file: z.object({}),

    concept: z.object({}),
});

export type StatisticsOverview = z.infer<typeof StatisticsOverviewSchema>;
