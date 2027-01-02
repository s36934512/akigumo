import { v7 as uuidv7 } from "uuid";

import { canonicalizeValue } from "#app/utils/object.js";

import type {
    ConceptReference,
    ConceptRegistryWithId,
} from "../schema/registry.js";

export function createConceptRegistry() {
    const conceptMap = new Map<string, ConceptRegistryWithId>();

    function resolveConceptId(concept: ConceptReference): string {
        if ("id" in concept) {
            return concept.id;
        }

        const key = JSON.stringify(canonicalizeValue(concept));
        const existingConcept = conceptMap.get(key);

        if (existingConcept) {
            return existingConcept.id;
        }

        const newConcept: ConceptRegistryWithId = {
            ...concept,
            id: uuidv7(),
        };

        conceptMap.set(key, newConcept);

        return newConcept.id;
    }

    return {
        conceptMap,
        resolveConceptId,
    };
}
