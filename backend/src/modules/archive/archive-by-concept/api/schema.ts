import { ArchiveTypeSchema } from "@akigumo/contracts";
import { z } from "zod";

export const ArchiveByConceptSchema = z.object({
    conceptId: z.uuid(),
});

export const ArchiveByConceptResponseSchema = z
    .object({
        id: z.uuid(),
        name: z.string(),
        type: ArchiveTypeSchema,
    })
    .array();

export const RequestSchema = ArchiveByConceptSchema;

export const ResponseSchema = ArchiveByConceptResponseSchema;
