import { isVisibleArchive } from "#app/modules/graph/cypher/archive.js";
import {
    isVisibleConcept,
    isVisibleStatement,
    matchDirectConcept,
    matchStatementConcept,
} from "#app/modules/graph/cypher/concept.js";
import { isActiveNode } from "#app/modules/graph/cypher/node.js";

export const query = `
    UNWIND range(0, size($archiveIdList) - 1) AS idx

    MATCH (a:Archive {id: $archiveIdList[idx]})-[h:HAS_STATE]->(state:EntityState)
    WHERE ${isVisibleArchive("a", "parent", "placement")}
        AND h.validToRevision IS NULL

    CALL (a) {
        OPTIONAL MATCH (a)-[cover:COVER]->(target:Archive:FileContainer)
        WHERE NOT a:FileContainer
            AND ${isVisibleArchive("target", "owner", "edge")}
            AND cover.validToRevision IS NULL
            AND cover.deletedAt IS NULL

        WITH target, cover
        ORDER BY cover.position, target.id
        LIMIT 1

        RETURN target AS firstCover
    }

    WITH idx, a, state,
        CASE
            WHEN a:FileContainer THEN a
            ELSE firstCover
        END AS container

    OPTIONAL MATCH (container)-[display:DISPLAY_AS]->(f:File)
    WHERE display.validToRevision IS NULL
        AND display.deletedAt IS NULL

    RETURN
        a.id AS archiveId,
        state.id AS stateId,
        a.createdAt AS createdAt,
        CASE
            WHEN a:FileContainer THEN 'FILE_CONTAINER'
            ELSE 'ARCHIVE'
        END AS type,
        f.id AS currentFileId,

        COLLECT {
            MATCH (a:FileContainer)-[version:DISPLAY_AS|DISPLAY_AS_HISTORY]->(file:File)
            WHERE version.deletedAt IS NULL
                AND (
                    (
                        type(version) = 'DISPLAY_AS'
                        AND version.validToRevision IS NULL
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
        } AS versionList,

        COLLECT {
            MATCH ${matchStatementConcept("a", "s", "c")}
            MATCH (s)-[:ABOUT_KEY]->(k:Concept)-[kh:HAS_STATE]->(ks:EntityState)
            WHERE ${isVisibleStatement("s", {
                key: "key",
                keyState: "keyState",
                value: "value",
                valueState: "valueState",
            })}
                AND ${isVisibleConcept("c", "ch")}
                AND ${isActiveNode("k")}
                AND kh.validToRevision IS NULL

            RETURN {
                conceptId: c.id,
                type: coalesce(s.type, ks.name)
            } AS reference

            UNION

            MATCH ${matchDirectConcept("a", "c")}
            WHERE ${isVisibleConcept("c", "ch")}

            RETURN {
                conceptId: c.id,
                type: null
            } AS reference
        } AS conceptList

    ORDER BY idx
`;
