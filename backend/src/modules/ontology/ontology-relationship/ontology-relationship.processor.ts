import type { OntologyRelationship } from "./ontology-relationship.schema.js";
import {
    collectOntologyEntityReference,
    findOntologyEntity,
    getConceptStructure,
} from "./ontology-relationship.service.js";

export async function ontologyRelationshipProcessor(
    input: OntologyRelationship,
) {
    const structure = await getConceptStructure(input);

    const reference = collectOntologyEntityReference(structure);

    const { conceptList, archiveList } = await findOntologyEntity(reference);

    return {
        conceptList,
        archiveList,
        statementList: structure.statementList,
        relationshipList: structure.relationshipList,
    };
}
