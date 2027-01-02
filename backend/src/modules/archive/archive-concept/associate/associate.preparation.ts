import { createConceptRegistry } from "#app/modules/ontology/lib/concept-registry.js";
import { uniqueArray } from "#app/utils/array.js";

import type { ArchiveConceptChange } from "../archive-concept.schema.js";
import type { ArchiveConcept } from "./associate.schema.js";

export function prepareArchiveConcept(input: ArchiveConcept[]) {
    const { conceptMap, resolveConceptId } = createConceptRegistry();

    const changeList: ArchiveConceptChange[] = input.map((item) => {
        const newConceptIdList = item.newConceptList.map(resolveConceptId);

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
        conceptList: [...conceptMap.values()],
        changeList,
    };
}
