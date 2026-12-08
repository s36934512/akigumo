import { z } from "zod";

import { MetadataSchema } from "../common/metadata.js";

export const ConceptRegistrySchema = z.object({
    name: z.string().regex(/\S/),
    description: z.string().optional(),
    metadata: MetadataSchema.optional(),
});

export type ConceptRegistry = z.infer<typeof ConceptRegistrySchema>;
