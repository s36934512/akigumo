import {
    getArchiveTypeExpression,
    isVisibleArchive,
} from "#app/modules/graph/cypher/archive.js";
import { projectArchiveConceptList } from "#app/modules/graph/cypher/archive-concept.js";
import { projectArchiveCurrentFile } from "#app/modules/graph/cypher/archive-file.js";
import { isCurrentRelationship } from "#app/modules/graph/cypher/relationship.js";
import { isCurrentState } from "#app/modules/graph/cypher/state.js";

const versionListProjection = `
    COLLECT {
        MATCH
            (a:FileContainer)
            -[version:DISPLAY_AS|DISPLAY_AS_HISTORY]->
            (file:File)

        WHERE version.deletedAt IS NULL
            AND (
                (
                    type(version) = 'DISPLAY_AS'
                    AND ${isCurrentRelationship("version")}
                )
                OR (
                    type(version) = 'DISPLAY_AS_HISTORY'
                    AND version.validToRevision IS NOT NULL
                )
            )

        WITH version, file
        ORDER BY version.validFromRevision DESC, file.id

        RETURN {
            fileId: file.id,
            name: version.resourcePath,
            current: type(version) = 'DISPLAY_AS'
        } AS item
    }
`;

export const query = `
    UNWIND range(0, size($archiveIdList) - 1) AS idx

    WITH idx, $archiveIdList[idx] AS archiveId

    MATCH (a:Archive {id: archiveId})
        -[h:HAS_STATE]->(state:EntityState)

    WHERE ${isVisibleArchive("a", "parent", "placement")}
        AND ${isCurrentState("h")}

    ${projectArchiveCurrentFile("a", "currentFileId")}

    RETURN
        a.id AS archiveId,
        state.id AS stateId,
        a.createdAt AS createdAt,

        ${getArchiveTypeExpression("a")} AS type,

        currentFileId,

        ${versionListProjection} AS versionList,

        ${projectArchiveConceptList("a")} AS conceptList

    ORDER BY idx
`;
