import { z } from "zod";

import { ArchiveSchema } from "../model/archive.js";

export const ArchiveQueryItemSchema = ArchiveSchema.extend({
    position: z.string().nullable(),
    currentFileId: z.string().nullable().optional(),
    conceptList: z
        .array(
            z.object({
                conceptId: z.uuid(),
                type: z.string().nullable(),
            }),
        )
        .optional(),
    conceptCount: z.int().optional(),
});

export const ArchiveQueryResponseSchema = z.object({
    archiveList: z.array(ArchiveQueryItemSchema),
    pagination: z.object({
        page: z.int(),
        pageSize: z.int(),
        total: z.int(),
        totalPage: z.int(),
        hasNextPage: z.boolean(),
    }),
});
