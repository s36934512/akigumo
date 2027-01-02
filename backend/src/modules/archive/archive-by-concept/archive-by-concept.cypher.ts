import { isVisibleArchive } from "#app/modules/graph/cypher/archive.js";
import {
    isVisibleConcept,
    isVisibleStatement,
    matchDirectConcept,
    matchStatementConcept,
} from "#app/modules/graph/cypher/concept.js";
import { isCurrentState } from "#app/modules/graph/cypher/state.js";

export const query = `
    UNWIND $conceptIdList AS conceptId

    MATCH (c:Concept {id: conceptId})
    WHERE ${isVisibleConcept("c", "ch")}

    CALL (c) {
        MATCH ${matchDirectConcept("a", "c")}
        WHERE a:Archive
        RETURN a

        UNION ALL

        MATCH ${matchStatementConcept("a", "s", "c", true)}
        WHERE a:Archive
            AND ${isVisibleStatement("s", {
                key: "key",
                keyState: "keyState",
                value: "value",
                valueState: "valueState",
            })}
        RETURN a
    }

    WITH DISTINCT a
    WHERE ${isVisibleArchive("a", "parent", "placement")}

    WITH a ORDER BY a.id
    WITH collect(a) AS archiveNodeList

    WITH size(archiveNodeList) AS total,
        archiveNodeList[$offset..$end] AS pageNodeList

    CALL (pageNodeList) {
        UNWIND pageNodeList AS a

        OPTIONAL MATCH (a)-[h:HAS_STATE]->(state:EntityState)
        WHERE ${isCurrentState("h")}

        WITH a, collect(state.id) AS stateIdList
        ORDER BY a.id

        RETURN collect({
            archiveId: a.id,
            stateIdList: stateIdList
        }) AS archiveList
    }

    RETURN total, archiveList
`;
