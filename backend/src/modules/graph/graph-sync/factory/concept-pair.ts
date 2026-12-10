import { z } from "zod";

import {
    ConceptPairAssociationSchema,
    type ConceptRegistryWithId,
    ConceptRegistryWithIdSchema,
} from "#app/modules/ontology/schema/index.js";

export const EntrySchema = z.object({
    conceptPool: ConceptRegistryWithIdSchema.array(),
    pairAssociationList: ConceptPairAssociationSchema.array(),
});

const PoolTaskPayloadSchema = ConceptRegistryWithIdSchema.transform((data) => {
    return {
        conceptId: data.id,
        conceptProps: {
            name: data.name ?? null,
        },
    };
});

export function buildConceptPoolTask(payload: ConceptRegistryWithId) {
    return PoolTaskPayloadSchema.parse(payload);
}
