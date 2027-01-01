import {
    hasArchivePlacement,
    isActiveContains,
    isArchiveParent,
    matchRoot,
} from "#app/modules/graph/cypher/archive.js";
import { isActiveNode } from "#app/modules/graph/cypher/node.js";

const readOrder = `
    RETURN
        toString(coalesce(parent._collectionRevision, 1)) AS collectionRevision,
        COLLECT {
            MATCH (parent)-[r:CONTAINS]->(child:Archive)
            WHERE ${isActiveContains("r")}
                AND ${isActiveNode("child")}
            RETURN child.id AS archiveId
            ORDER BY r.position, archiveId
        } AS orderedChildIdList
`;

export const getRootArchiveListCypher = `
    ${matchRoot("parent")}
    ${readOrder}
`;

export const getChildArchiveListCypher = `
    MATCH (parent:Archive {id: $parentId})
    WHERE ${isArchiveParent("parent")}
        AND ${isActiveNode("parent")}
        AND ${hasArchivePlacement("parent", "owner", "placement")}
    ${readOrder}
`;
