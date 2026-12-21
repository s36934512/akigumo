import { defineEventContract } from "#app/contracts/index.js";
import { defineProcessor } from "#app/kernel/index.js";
import { EquivalenceSchema } from "../../schema/equivalence.js";

export const ONTOLOGY_EQUIVALENCE = "ONTOLOGY_EQUIVALENCE";
export const equivalenceProcessor = defineProcessor(
    ONTOLOGY_EQUIVALENCE,
    EquivalenceSchema,
    async (input) => input.payload,
);
export const EquivalenceEvent = defineEventContract(ONTOLOGY_EQUIVALENCE, [
    { code: "SUCCEEDED", dataSchema: EquivalenceSchema },
]);
