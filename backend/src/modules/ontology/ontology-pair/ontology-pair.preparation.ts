import { createConceptRegistry } from "../lib/concept-registry.js";
import type { OntologyPair } from "./ontology-pair.schema.js";

export function prepareConceptPair(input: OntologyPair[]) {
    const { conceptMap, resolveConceptId } = createConceptRegistry();
    const pairAssociationList = input.map(
        ({ targetId, retireStatementId, removeValueIdList, pairList }) => ({
            targetId,
            retireStatementId,
            removeValueIdList,
            conceptPairList: pairList.map(({ statement, value }) => ({
                keyConceptId: resolveConceptId(statement),
                valueConceptIdList: value.map(resolveConceptId),
            })),
        }),
    );
    return { conceptPool: [...conceptMap.values()], pairAssociationList };
}
