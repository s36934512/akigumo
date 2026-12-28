import {
    isActiveContains,
    matchRoot,
} from "#app/modules/graph/cypher/archive.js";

const validateChildren = `
    UNWIND $archiveIdList AS archiveId

    OPTIONAL MATCH (parent)-[r:CONTAINS]->(child:Archive {
        id: archiveId
    })
    WHERE ${isActiveContains("r")}

    RETURN
        count(DISTINCT archiveId) AS requestedCount,
        count(DISTINCT child.id) AS matchedCount
`;

export const validateArchiveChildrenCypher = `
    MATCH (parent:Archive {id: $parentId})
    ${validateChildren}
`;

export const validateRootChildrenCypher = `
    ${matchRoot("parent")}
    ${validateChildren}
`;
