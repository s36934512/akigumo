import { z } from "zod";

import { defineEventContract } from "#app/contracts/index.js";
import { defineProcessor } from "#app/kernel/index.js";
import {
    ConceptPairAssociationSchema,
    ConceptRegistryWithIdSchema,
} from "#app/modules/ontology/schema/index.js";

import { prepareArchiveConceptPair } from "./archive-concept-pair.preparation.js";
import { ArchiveConceptPairSchema } from "./archive-concept-pair.schema.js";
import { createConceptBatch } from "./archive-concept-pair.service.js";

export const ARCHIVE_CONCEPT_PAIR = "ARCHIVE_CONCEPT_PAIR";

export const archiveConceptPairWorkflowInputProcessor = defineProcessor(
    ARCHIVE_CONCEPT_PAIR,
    ArchiveConceptPairSchema.array(),
    async (input) => {
        const { conceptPool, pairAssociationList } = prepareArchiveConceptPair(
            input.payload,
        );

        await createConceptBatch(conceptPool);

        return { conceptPool, pairAssociationList };
    },
);

export const ArchiveConceptPairEvent = defineEventContract(
    ARCHIVE_CONCEPT_PAIR,
    [
        {
            code: "SUCCEEDED",
            dataSchema: z.object({
                conceptPool: ConceptRegistryWithIdSchema.array(),
                pairAssociationList: ConceptPairAssociationSchema.array(),
            }),
        },
    ],
);
