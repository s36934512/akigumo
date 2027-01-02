import {
    hasRootLabel,
    isActivePlacement,
} from "#app/modules/graph/cypher/archive.js";
import { isActiveNode } from "#app/modules/graph/cypher/node.js";
import { isCurrentState } from "#app/modules/graph/cypher/state.js";

export const getArchiveParentsCypher = `
    MATCH (child:Archive {id: $archiveId})<-[r:CONTAINS]-(parent)
    WHERE ${isActivePlacement("parent", "r")}
        AND ${isActiveNode("child")}

    CALL (parent) {
        WITH parent
        WHERE ${hasRootLabel("parent")}

        RETURN {
            type: "ROOT"
        } AS result

        UNION

        WITH parent
        WHERE parent:Archive
            AND ${isActiveNode("parent")}

        MATCH (parent)-[h:HAS_STATE]->(state:EntityState)
        WHERE ${isCurrentState("h")}

        RETURN {
            type: "ARCHIVE",
            archiveId: parent.id,
            name: state.name
        } AS result
    }

    RETURN DISTINCT result AS parent
    ORDER BY
        CASE WHEN parent.type = "ROOT" THEN 0 ELSE 1 END,
        parent.name,
        parent.archiveId
`;
