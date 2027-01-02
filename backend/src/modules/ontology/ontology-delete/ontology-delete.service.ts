import { findConcept } from "../ontology-resolver/ontology-resolver.repository.js";
export async function deleteConceptList(conceptIdList: string[]) {
    if ((await findConcept(conceptIdList)).length !== conceptIdList.length)
        throw new Error("CONCEPT_UNAVAILABLE");
    return conceptIdList;
}
