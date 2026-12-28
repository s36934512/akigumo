import {
    hasRootLabel,
    isActivePlacement,
} from "#app/modules/graph/cypher/archive.js";

export const getArchiveParentsCypher = `
    MATCH (child:Archive {id: $archiveId})<-[r:CONTAINS]-(parent)
    WHERE ${isActivePlacement("parent", "r")}
        
    RETURN DISTINCT CASE
        WHEN ${hasRootLabel("parent")} THEN {type: "ROOT"}
        ELSE {type: "ARCHIVE", archiveId: parent.id}
    END AS parent
`;
