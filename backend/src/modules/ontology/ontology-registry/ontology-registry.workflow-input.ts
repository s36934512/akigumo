import { z } from "zod";

import { defineEventContract } from "#app/contracts/index.js";
import { defineProcessor } from "#app/kernel/index.js";

import { OntologyRegistrySchema } from "./ontology-registry.schema.js";
import * as service from "./ontology-registry.service.js";

export const ONTOLOGY_REGISTRY = "ONTOLOGY_REGISTRY";

export const ontologyRegistryProcessor = defineProcessor(
    ONTOLOGY_REGISTRY,
    OntologyRegistrySchema,
    async (input) => {
        const conceptIdList = await service.createConceptBatch(input.payload);

        return { conceptIdList };
    },
);

export const OntologyRegistryEvent = defineEventContract(ONTOLOGY_REGISTRY, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            conceptIdList: z.uuid().array(),
        }),
    },
]);
