import { z } from "zod";

import { JsonValueSchema } from "#app/shared/schema/json.js";

export const ArchiveSchema = z.object({
    id: z.uuid(),
    type: z.enum(["ARCHIVE", "FILE_CONTAINER"]),
    name: z.string(),
    description: z.string().nullable(),
    metadata: JsonValueSchema,
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
});

export type Archive = z.infer<typeof ArchiveSchema>;
