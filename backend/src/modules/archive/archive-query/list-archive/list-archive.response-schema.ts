import { z } from "zod";

import { ArchiveModelSchema } from "#app/generated/zod/schemas/index.js";
import {
    ArchiveFileFormatSchema,
    ArchiveParentSchema,
} from "#app/modules/archive/schema/index.js";

export const ArchivePlacementSchema = z.object({
    parent: ArchiveParentSchema,
    position: z.string(),

    deletionId: z.uuid().nullable(),
    deletedAt: z.date().nullable(),
});

export const ArchiveCollectionItemSchema = z.object({
    archive: ArchiveModelSchema,
    placement: ArchivePlacementSchema,

    currentFileId: z.uuid().nullable().optional(),
    currentFileFormat: ArchiveFileFormatSchema.optional(),

    conceptList: z
        .object({
            conceptId: z.uuid(),
            type: z.string().nullable(),
        })
        .array()
        .optional(),

    conceptCount: z.int().nonnegative().optional(),
});

export const ListArchiveResultSchema = z.object({
    archiveList: ArchiveCollectionItemSchema.array(),

    pagination: z.object({
        total: z.int().nonnegative(),
        pageSize: z.int().positive(),
        nextCursor: z.string().nullable(),
        previousCursor: z.string().nullable(),
        hasNextPage: z.boolean(),
        hasPreviousPage: z.boolean(),
    }),
});

export const ListArchiveResponseSchema = z.object({
    type: z.literal("LIST_ARCHIVE"),
    data: ListArchiveResultSchema,
});
