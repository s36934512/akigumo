import { createConceptRegistry } from "#app/modules/ontology/lib/concept-registry.js";

import type { ArchiveConceptPair } from "./archive-concept-pair.schema.js";

export function prepareArchiveConceptPair(input: ArchiveConceptPair[]) {
    const { conceptMap, resolveConceptId } = createConceptRegistry();

    const taskList = input.map(({ targetId, pairList }) => {
        const valueSetMap = new Map<string, Set<string>>();

        for (const { statement, value } of pairList) {
            const keyConceptId = resolveConceptId(statement);
            const valueSet = valueSetMap.get(keyConceptId) ?? new Set<string>();

            for (const concept of value) {
                valueSet.add(resolveConceptId(concept));
            }

            valueSetMap.set(keyConceptId, valueSet);
        }

        return {
            targetId,
            conceptPairList: Array.from(
                valueSetMap,
                ([keyConceptId, valueSet]) => ({
                    keyConceptId,
                    valueConceptIdList: [...valueSet].sort(),
                }),
            ),
        };
    });

    return {
        conceptList: [...conceptMap.values()],
        taskList,
    };
}
