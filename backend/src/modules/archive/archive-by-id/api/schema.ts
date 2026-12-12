import { z } from "zod";

import { ArchiveOpenapiSchema } from "#app/modules/archive/schema/index.js";
import { ConceptOpenapiSchema } from "#app/modules/ontology/schema/index.js";

export const ArchiveByIdSchema = z.object({
    archiveId: z.uuid(),
    showDeleted: z.boolean().default(false),
});

export type ArchiveById = z.infer<typeof ArchiveByIdSchema>;

export const ArchiveByIdResponseSchema = z.object({
    archive: ArchiveOpenapiSchema,
    currentFileId: z.uuid().nullable(),
    conceptList: z
        .object({
            concept: ConceptOpenapiSchema,
            type: z.string().nullable(),
        })
        .array(),
});

export const RequestSchema = ArchiveByIdSchema;

export const ResponseSchema = ArchiveByIdResponseSchema;
