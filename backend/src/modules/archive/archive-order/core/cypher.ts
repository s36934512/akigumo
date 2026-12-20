const readOrder = `
    WITH parent, toString(coalesce(parent._collectionRevision, 1)) AS collectionRevision
    RETURN collectionRevision, COLLECT {
        MATCH (parent)-[r:CONTAINS]->(child:Archive)
        WHERE r.deletedAt IS NULL
        RETURN child.id AS archiveId
        ORDER BY r.position, archiveId
    } AS orderedChildIdList
`;

export const getRootArchiveListCypher = `
    MATCH (parent:Root {singletonKey: "ROOT"})
    ${readOrder}
`;

export const getChildArchiveListCypher = `
    MATCH (parent:Archive {id: $parentId})
    ${readOrder}
`;
