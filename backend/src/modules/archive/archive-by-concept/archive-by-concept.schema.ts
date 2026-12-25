import { z } from "zod";

import { ArchiveTypeSchema } from "#app/generated/zod/schemas/index.js";

export const ArchiveByConceptSchema = z.object({
    includeEquivalent: z.boolean().optional(),
    conceptId: z.uuid(),
    showDeleted: z.boolean().default(false),
});

export type ArchiveByConcept = z.infer<typeof ArchiveByConceptSchema>;

export const ArchiveByConceptResponseSchema = z
    .object({
        id: z.uuid(),
        name: z.string(),
        type: ArchiveTypeSchema,
    })
    .array();

export const RequestSchema = ArchiveByConceptSchema;

export const ResponseSchema = ArchiveByConceptResponseSchema;
