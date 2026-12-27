const validateChildren = `
    UNWIND $archiveIdList AS archiveId

    OPTIONAL MATCH (parent)-[r:CONTAINS]->(child:Archive {
        id: archiveId
    })
    WHERE r.deletedAt IS NULL

    RETURN
        count(DISTINCT archiveId) AS requestedCount,
        count(DISTINCT child.id) AS matchedCount
`;

export const validateArchiveChildrenCypher = `
    MATCH (parent:Archive {id: $parentId})
    ${validateChildren}
`;

export const validateRootChildrenCypher = `
    MATCH (parent:Root {singletonKey: "ROOT"})
    ${validateChildren}
`;
