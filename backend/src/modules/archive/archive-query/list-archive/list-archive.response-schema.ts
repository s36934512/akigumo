import { z } from "zod";

import {
    ArchiveConceptReferenceSchema,
    ArchiveFileFormatSchema,
    ArchiveParentSchema,
    ArchiveSchema,
} from "#app/modules/archive/schema/index.js";
import { GraphRevisionSchema } from "#app/modules/graph/graph-revision.js";

const ArchivePlacementSchema = z.object({
    placementId: z.uuid(),
    parent: ArchiveParentSchema,
    position: z.string(),
});

export const ArchiveCollectionItemSchema = z.object({
    archive: ArchiveSchema,

    placement: ArchivePlacementSchema,

    currentFileId: z.uuid().nullable().optional(),
    currentFileFormat: ArchiveFileFormatSchema.nullable().optional(),

    conceptList: ArchiveConceptReferenceSchema.array().optional(),

    conceptCount: z.int().nonnegative().optional(),
});

export const ListArchiveResultSchema = z.object({
    revision: GraphRevisionSchema,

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
