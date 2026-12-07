import { ArchiveStatusSchema, ArchiveTypeSchema } from "@akigumo/contracts";

import { z } from "@hono/zod-openapi";

const ArchiveTypeStatisticSchema = z.object({
    type: ArchiveTypeSchema,
    count: z.int().nonnegative(),
});

const ArchiveStatusStatisticSchema = z.object({
    status: ArchiveStatusSchema,
    count: z.int().nonnegative(),
});

const MimeTypeStatisticSchema = z.object({
    mimeType: z.string().nullable(),
    count: z.int().nonnegative(),
    size: z.string(),
});

export const StatisticsOverviewSchema = z.object({
    archive: z.object({
        total: z.int().nonnegative(),
        deleted: z.int().nonnegative(),
        byType: z.array(ArchiveTypeStatisticSchema),
        byStatus: z.array(ArchiveStatusStatisticSchema),
    }),

    file: z.object({
        total: z.int().nonnegative(),
        deleted: z.int().nonnegative(),
        totalSize: z.string(),
        byMimeType: z.array(MimeTypeStatisticSchema),
    }),

    concept: z.object({
        total: z.int().nonnegative(),
        deleted: z.int().nonnegative(),
        verified: z.int().nonnegative(),
        unverified: z.int().nonnegative(),
    }),
});

export type StatisticsOverview = z.infer<typeof StatisticsOverviewSchema>;
