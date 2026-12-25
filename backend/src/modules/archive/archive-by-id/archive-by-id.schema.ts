import { z } from "zod";

import {
    ArchiveModelSchema,
    ConceptModelSchema,
} from "#app/generated/zod/schemas/index.js";
import { ArchiveFileFormatSchema } from "#app/modules/archive/schema/index.js";

export const ArchiveByIdSchema = z.object({
    archiveId: z.uuid(),
    showDeleted: z.boolean().default(false),
});

export type ArchiveById = z.infer<typeof ArchiveByIdSchema>;

export const ArchiveByIdResponseSchema = z.object({
    archive: ArchiveModelSchema,
    currentFileId: z.uuid().nullable(),
    currentFileFormat: ArchiveFileFormatSchema.optional(),
    versionList: z
        .object({
            fileId: z.uuid(),
            name: z.string().nullable(),
            current: z.boolean(),
        })
        .array()
        .optional(),
    conceptList: z
        .object({
            concept: ConceptModelSchema,
            type: z.string().nullable(),
        })
        .array(),
});

export const RequestSchema = ArchiveByIdSchema.strict();

export const RequestBatchSchema = ArchiveByIdSchema.array()
    .min(1)
    .refine(
        (list) =>
            new Set(list.map((item) => item.archiveId)).size === list.length,
        { message: "Archive ID 不可重複" },
    );

export const ResponseSchema = ArchiveByIdResponseSchema.array();
