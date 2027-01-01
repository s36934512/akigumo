import { v7 as uuidv7 } from "uuid";

import type { ConceptRegistryWithId } from "#app/modules/ontology/schema/index.js";
import { uniqueArray } from "#app/utils/array.js";
import { canonicalizeValue } from "#app/utils/object.js";

import type { ArchiveConceptChange } from "../archive-concept.schema.js";
import type { ArchiveConcept } from "./associate.schema.js";

export function prepareArchiveConcept(input: ArchiveConcept[]) {
    const conceptMap = new Map<string, ConceptRegistryWithId>();

    const changeList: ArchiveConceptChange[] = input.map((item) => {
        const newConceptIdList = item.newConceptList.map((concept) => {
            const key = JSON.stringify(canonicalizeValue(concept));

            const existingConcept = conceptMap.get(key);

            if (existingConcept) {
                return existingConcept.id;
            }

            const newConcept = {
                ...concept,
                id: uuidv7(),
            };

            conceptMap.set(key, newConcept);

            return newConcept.id;
        });

        return {
            archiveId: item.archiveId,
            addConceptIdList: uniqueArray([
                ...item.conceptIdList,
                ...newConceptIdList,
            ]),
            removeConceptIdList: [],
        };
    });

    return {
        conceptList: Array.from(conceptMap.values()),
        changeList,
    };
}
