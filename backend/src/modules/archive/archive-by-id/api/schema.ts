import { z } from "zod";

import {
    ArchiveModelSchema,
    ConceptModelSchema,
} from "#app/generated/zod/schemas/index.js";

export const ArchiveByIdSchema = z.object({
    archiveId: z.uuid(),
    showDeleted: z.boolean().default(false),
});

export type ArchiveById = z.infer<typeof ArchiveByIdSchema>;

export const ArchiveByIdResponseSchema = z.object({
    archive: ArchiveModelSchema,
    currentFileId: z.uuid().nullable(),
    conceptList: z
        .object({
            concept: ConceptModelSchema,
            type: z.string().nullable(),
        })
        .array(),
});

export const RequestSchema = ArchiveByIdSchema;

export const ResponseSchema = ArchiveByIdResponseSchema;
