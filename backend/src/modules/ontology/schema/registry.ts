import { z } from "zod";

import { JsonValueSchema } from "#app/shared/schema/json.js";

export const ConceptRegistrySchema = z.object({
    name: z.string().regex(/\S/),
    description: z.string().optional(),
    metadata: JsonValueSchema.optional(),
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

export const ExistingConceptSchema = z.strictObject({
    id: z.uuid().toLowerCase(),
});

export const ConceptReferenceSchema = z.union([
    ExistingConceptSchema,
    ConceptRegistrySchema,
]);

export type ConceptReference = z.infer<typeof ConceptReferenceSchema>;
