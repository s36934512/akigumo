import { z } from "zod";

export const ArchiveConceptReferenceSchema = z.object({
    conceptId: z.uuid(),
    type: z.string().nullable(),
});

export type ArchiveConceptReference = z.infer<
    typeof ArchiveConceptReferenceSchema
>;
