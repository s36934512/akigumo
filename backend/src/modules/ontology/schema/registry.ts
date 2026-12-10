import { z } from "zod";

import { JsonValueSchema } from "#app/shared/schema/json.js";

export const ConceptRegistrySchema = z.object({
    name: z.string().regex(/\S/),
    description: z.string().optional(),
    metadata: z.json().optional(),
});

export type ConceptRegistry = z.infer<typeof ConceptRegistrySchema>;

export const ConceptRegistryOpenapiSchema = ConceptRegistrySchema.extend({
    metadata: JsonValueSchema.optional(),
});

export const ConceptRegistryWithIdSchema = ConceptRegistrySchema.extend({
    id: z.uuid(),
});

export type ConceptRegistryWithId = z.infer<typeof ConceptRegistryWithIdSchema>;

export const ConceptRegistryWithTemporaryIdSchema =
    ConceptRegistrySchema.extend({
        temporaryId: z.uuid(),
    });

export type ConceptRegistryWithTemporaryId = z.infer<
    typeof ConceptRegistryWithTemporaryIdSchema
>;
