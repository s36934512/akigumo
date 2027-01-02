import { isVisibleArchive } from "#app/modules/graph/cypher/archive.js";
import { isVisibleConcept } from "#app/modules/graph/cypher/concept.js";
import { isCurrentState } from "#app/modules/graph/cypher/state.js";

export const visibleEndpointsCypher = `
    RETURN all(id IN $archiveIdList WHERE EXISTS {
        MATCH (a:Archive {id: id})-[h:HAS_STATE]->(:EntityState)
        WHERE ${isVisibleArchive("a", "p", "r")}
            AND ${isCurrentState("h")}
    }) AND all(id IN $conceptIdList WHERE EXISTS {
        MATCH (c:Concept {id: id})
        WHERE ${isVisibleConcept("c", "s")}
    }) AS available
`;
