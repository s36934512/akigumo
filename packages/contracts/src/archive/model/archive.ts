import { z } from "zod";

import { ArchiveStatusSchema, ArchiveTypeSchema } from "../archive-enum.js";

export const ArchiveSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    description: z.string().nullable(),
    metadata: z.json().nullable(),
    type: ArchiveTypeSchema,
    status: ArchiveStatusSchema,
    publishedDate: z.coerce.date().nullable(),
    createdAt: z.coerce.date(),
    updatedAt: z.coerce.date(),
    deletedAt: z.coerce.date().nullable(),
});

export type Archive = z.infer<typeof ArchiveSchema>;
