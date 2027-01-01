import { z } from "zod";

export const ArchiveByConceptSchema = z.strictObject({
    conceptId: z.uuid().toLowerCase(),
    page: z.int().positive().max(2_147_483_647).default(1),
    pageSize: z.int().positive().max(100).default(30),
    includeEquivalent: z.boolean().default(false),
});

export type ArchiveByConcept = z.infer<typeof ArchiveByConceptSchema>;

export const ArchiveItemSchema = z.object({
    id: z.uuid(),
    name: z.string(),
});

export const RequestSchema = ArchiveByConceptSchema;

export const ResponseSchema = z.object({
    archiveList: ArchiveItemSchema.array(),
    pagination: z.object({
        total: z.int().nonnegative(),
        page: z.int().positive(),
        pageSize: z.int().positive(),
    }),
});
