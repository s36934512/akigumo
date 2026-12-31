import { z } from "zod";

import {
    ArchiveFileFormatSchema,
    ArchiveParentSchema,
} from "#app/modules/archive/schema/index.js";

import { JsonValueSchema } from "#app/shared/schema/json.js";
import { ArchiveQueryRevisionSchema } from "./list-archive.revision.js";

const ArchivePlacementSchema = z.object({
    placementId: z.uuid(),
    parent: ArchiveParentSchema,
    position: z.string(),
});

export const ArchiveCollectionItemSchema = z.object({
    archive: z.object({
        id: z.uuid(),
        type: z.enum(["ARCHIVE", "FILE_CONTAINER"]),
        name: z.string(),
        description: z.string().nullable(),
        metadata: JsonValueSchema,
        createdAt: z.iso.datetime(),
        updatedAt: z.iso.datetime(),
    }),

    placement: ArchivePlacementSchema,

    currentFileId: z.uuid().nullable().optional(),
    currentFileFormat: ArchiveFileFormatSchema.nullable().optional(),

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
    revision: ArchiveQueryRevisionSchema,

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
