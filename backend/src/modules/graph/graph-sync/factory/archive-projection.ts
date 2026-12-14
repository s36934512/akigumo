import { z } from "zod";

export const ArchiveProjectionSchema = z
    .object({
        name: z.string(),
        createdAt: z.date(),
        updatedAt: z.date(),
    })
    .transform((archive) => ({
        name: archive.name,
        sourceCreatedAt: archive.createdAt.toISOString(),
        sourceUpdatedAt: archive.updatedAt.toISOString(),
    }));
