import type { OntologyResolver } from "./ontology-resolver.schema.js";
import { getNeighborsStructure } from "./neighbors/neighbors.service.js";
import { findConcept } from "./ontology-resolver.repository.js";
import { getRootStructure } from "./root/root.service.js";

async function enrichConceptNodeList(conceptIdList: string[]) {
    const conceptList = await findConcept(conceptIdList);

    return conceptList.map((concept) => ({
        id: concept.id,
        name: concept.name,
    }));
}

export async function ontologyResolverProcessor(input: OntologyResolver) {
    switch (input.operation) {
        case "ROOT": {
            const structure = await getRootStructure(input);

            const [isolatedNodeList, keyOnlyNodeList] = await Promise.all([
                enrichConceptNodeList(
                    structure.isolated.nodeList.map((node) => node.id),
                ),
                enrichConceptNodeList(
                    structure.keyOnly.nodeList.map((node) => node.id),
                ),
            ]);

            return {
                isolated: {
                    ...structure.isolated,
                    nodeList: isolatedNodeList,
                },
                keyOnly: {
                    ...structure.keyOnly,
                    nodeList: keyOnlyNodeList,
                },
            };
        }

        case "NEIGHBORS": {
            const structure = await getNeighborsStructure(input);

            const nodeList = await enrichConceptNodeList(structure.nodeIdList);

            return {
                nodeList,
                statementList: structure.statementList,
                pagination: structure.pagination,
            };
        }
    }
}
