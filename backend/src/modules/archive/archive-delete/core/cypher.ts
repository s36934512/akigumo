export const validateArchiveChildrenCypher = `
    MATCH (parent:Archive { id: $parentArchiveId })

    UNWIND $archiveIdList AS archiveId

    OPTIONAL MATCH (parent)-[relationship:CONTAINS]->(child:Archive {
        id: archiveId
    })
    WHERE relationship.deletedAt IS NULL

    RETURN
        count(DISTINCT archiveId) AS requestedCount,
        count(DISTINCT child.id) AS matchedCount
`;

export const validateRootChildrenCypher = `
    MATCH (parent:Root {singletonKey: "ROOT"})

    UNWIND $archiveIdList AS archiveId

    OPTIONAL MATCH (parent)-[relationship:CONTAINS]->(child:Archive {
        id: archiveId
    })
    WHERE relationship.deletedAt IS NULL

    RETURN
        count(DISTINCT archiveId) AS requestedCount,
        count(DISTINCT child.id) AS matchedCount
`;
