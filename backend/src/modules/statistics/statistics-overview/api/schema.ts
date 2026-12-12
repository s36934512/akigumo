import { z } from "@hono/zod-openapi";

import {
    ArchiveStatusSchema,
    ArchiveTypeSchema,
} from "#app/generated/zod/schemas/index.js";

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
        byType: ArchiveTypeStatisticSchema.array(),
        byStatus: ArchiveStatusStatisticSchema.array(),
    }),

    file: z.object({
        total: z.int().nonnegative(),
        deleted: z.int().nonnegative(),
        totalSize: z.string(),
        byMimeType: MimeTypeStatisticSchema.array(),
    }),

    concept: z.object({
        total: z.int().nonnegative(),
        deleted: z.int().nonnegative(),
        verified: z.int().nonnegative(),
        unverified: z.int().nonnegative(),
    }),
});

export type StatisticsOverview = z.infer<typeof StatisticsOverviewSchema>;
