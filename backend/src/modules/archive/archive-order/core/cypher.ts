export const getRootArchiveListCypher = `
    MATCH (:Root {singletonKey: "ROOT"})-[r:CONTAINS]->(child:Archive)
    WHERE r.deletedAt IS NULL
    
    RETURN child.id AS archiveId, r.position AS position
    ORDER BY position ASC, archiveId ASC
`;

export const getChildArchiveListCypher = `
    MATCH (:Archive {id: $parentId})-[r:CONTAINS]->(child:Archive)
    WHERE r.deletedAt IS NULL

    RETURN child.id AS archiveId, r.position AS position
    ORDER BY position ASC, archiveId ASC
`;
