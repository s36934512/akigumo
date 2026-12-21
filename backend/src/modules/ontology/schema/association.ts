import { z } from "zod";

import { ConceptRegistrySchema, ConceptRegistryWithIdSchema } from "./registry.js";

export const ConceptAssociationInputSchema = z.object({
    targetId: z.uuid(),
    conceptIdList: z.uuid().array(),
});

export const ConceptAssociationSyncSchema = z.object({
    conceptPool: ConceptRegistryWithIdSchema.pick({ id: true, name: true }).array(),
    associationList: ConceptAssociationInputSchema.extend({
        removeConceptIdList: z.uuid().array().optional(),
    }).array(),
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
    targetType: z.literal("CONCEPT").optional(),
    retireStatementId: z.string().optional(),
    removeValueIdList: z.uuid().array().min(1).optional(),
    conceptPairList: ConceptPairItemSchema.array(),
});
