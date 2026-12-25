export const getArchiveParentsCypher = `
    MATCH (child:Archive {id: $archiveId})<-[r:CONTAINS]-(parent)
    WHERE r.deletedAt IS NULL
        AND (parent:Archive OR (parent:Root AND parent.singletonKey = "ROOT"))
        
    RETURN DISTINCT CASE
        WHEN parent:Root THEN {type: "ROOT"}
        ELSE {type: "ARCHIVE", archiveId: parent.id}
    END AS parent
`;
