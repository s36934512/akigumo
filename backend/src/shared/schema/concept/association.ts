import { ConceptRegistrySchema } from "@akigumo/contracts";
import { z } from "zod";

export const ConceptPairItemSchema = z.object({
    keyConceptId: z.uuid(),
    valueConceptIdList: z.uuid().array(),
});

export const ConceptPairAssociationSchema = z.object({
    targetId: z.uuid(),
    conceptPairList: ConceptPairItemSchema.array(),
});

export const ConceptAssociationInputSchema = z.object({
    targetId: z.uuid(),
    conceptIdList: z.uuid().array(),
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
