import { z } from "zod";

import { ConceptRegistrySchema } from "./registry.js";

export const ConceptAssociationInputSchema = z.object({
    targetId: z.uuid(),
    conceptIdList: z.uuid().array(),
});

export const ConceptAssociationSchema = z.object({
    conceptIdList: z.uuid().array(),
    newConceptList: ConceptRegistrySchema.array(),
});

export const ConceptPairItemSchema = z.object({
    keyConceptId: z.uuid(),
    valueConceptIdList: z.uuid().array(),
});

export const ConceptPairAssociationSchema = z.object({
    targetId: z.uuid(),
    conceptPairList: ConceptPairItemSchema.array(),
});
