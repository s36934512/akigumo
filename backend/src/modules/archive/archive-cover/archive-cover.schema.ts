import { z } from "zod";

export const ArchiveCoverImageSchema = z.object({
    containerId: z.uuid(),
    fileId: z.uuid(),
    name: z.string(),
});

export const ArchiveCoverQuerySchema = z.object({
    archiveId: z.uuid(),
    includeCandidates: z.boolean().optional(),
});

export type ArchiveCoverImage = z.infer<typeof ArchiveCoverImageSchema>;

export type ArchiveCoverQuery = z.infer<typeof ArchiveCoverQuerySchema>;

export const RequestSchema = ArchiveCoverQuerySchema;

export const ResponseSchema = z.object({
    coverList: ArchiveCoverImageSchema.array(),
    candidateList: ArchiveCoverImageSchema.array().optional(),
});
