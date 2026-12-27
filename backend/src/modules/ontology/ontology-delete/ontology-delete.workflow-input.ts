import { z } from "zod";

import { defineEventContract } from "#app/contracts/index.js";
import { defineProcessor } from "#app/kernel/index.js";

import { OntologyDeleteSchema } from "./ontology-delete.schema.js";
import { deleteConceptList } from "./ontology-delete.service.js";

export const ONTOLOGY_DELETE = "ONTOLOGY_DELETE";

export const ontologyDeleteProcessor = defineProcessor(
    ONTOLOGY_DELETE,
    OntologyDeleteSchema,
    async (input) => {
        const conceptIdList = await deleteConceptList(
            input.payload.conceptIdList,
        );

        return { conceptIdList };
    },
);

export const OntologyDeleteEvent = defineEventContract(ONTOLOGY_DELETE, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            conceptIdList: z.uuid().array(),
        }),
    },
]);
