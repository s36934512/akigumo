import { z } from "zod";

import { defineEventContract } from "#app/contracts/index.js";
import { defineProcessor } from "#app/kernel/index.js";
import {
    ConceptPairAssociationSchema,
    ConceptRegistryWithIdSchema,
} from "#app/modules/ontology/schema/index.js";

import { OntologyPairSchema } from "./ontology-pair.schema.js";
import { prepareConceptPair } from "./ontology-pair.preparation.js";
import { createConceptBatch } from "./ontology-pair.service.js";

export const ONTOLOGY_PAIR = "ONTOLOGY_PAIR";

export const ontologyPairProcessor = defineProcessor(
    ONTOLOGY_PAIR,
    OntologyPairSchema.array(),
    async (input) => {
        const { conceptPool, pairAssociationList } = prepareConceptPair(
            input.payload,
        );

        if (conceptPool.length) await createConceptBatch(conceptPool);

        return { conceptPool, pairAssociationList };
    },
);

export const OntologyPairEvent = defineEventContract(ONTOLOGY_PAIR, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            conceptPool: ConceptRegistryWithIdSchema.array(),
            pairAssociationList: ConceptPairAssociationSchema.array(),
        }),
    },
]);
