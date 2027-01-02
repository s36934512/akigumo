import { defineEventContract } from "#app/contracts/index.js";
import { defineProcessor } from "#app/kernel/index.js";
import { ConceptAssociationSyncSchema } from "#app/modules/ontology/schema/index.js";

import { OntologyAssociationSchema } from "./ontology-association.schema.js";
import { prepareConceptAssociation } from "./ontology-association.preparation.js";
// import { createConceptBatch } from "./ontology-association.service.js";

export const ONTOLOGY_ASSOCIATION = "ONTOLOGY_ASSOCIATION";

// export const ontologyAssociationProcessor = defineProcessor(
    // ONTOLOGY_ASSOCIATION,
    // OntologyAssociationSchema.array(),
    // async (input) => {
        // const prepared = prepareConceptAssociation(input.payload);

        // const syncPayload = ConceptAssociationSyncSchema.parse(prepared);
        // await createConceptBatch(prepared.conceptPool);

        // return syncPayload;
    // },
// );

export const OntologyAssociationEvent = defineEventContract(ONTOLOGY_ASSOCIATION, [
    {
        code: "SUCCEEDED",
        dataSchema: ConceptAssociationSyncSchema,
    },
]);
