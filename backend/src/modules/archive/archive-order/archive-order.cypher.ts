import {
    isActiveContains,
    matchRoot,
} from "#app/modules/graph/cypher/archive.js";

const readOrder = `
    WITH parent, toString(coalesce(parent._collectionRevision, 1)) AS collectionRevision
    RETURN collectionRevision, COLLECT {
        MATCH (parent)-[r:CONTAINS]->(child:Archive)
        WHERE ${isActiveContains("r")}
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
    ${readOrder}
`;
