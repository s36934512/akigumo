import { isActiveContains } from "#app/modules/graph/cypher/archive.js";
import {
    matchDirectConcept,
    matchValueConcept,
} from "#app/modules/graph/cypher/concept.js";

export const getArchiveGraphInfoCypher = `
    MATCH (i:Archive)
    WHERE i.id IN $archiveIdList

    OPTIONAL MATCH (i)-[:DISPLAY_AS]->(f:File)

    OPTIONAL MATCH ${matchValueConcept("i", "s", "cp")}

    WITH i, f,
        collect(DISTINCT
            CASE
                WHEN cp IS NOT NULL
                THEN {conceptId: cp.id, type: s.type}
            END
        ) AS withConceptList

    OPTIONAL MATCH ${matchDirectConcept("i", "c")}

    WITH i, f, withConceptList,
        collect(DISTINCT
            CASE
                WHEN c IS NOT NULL
                THEN {conceptId: c.id, type: null}
            END
        ) AS hasConceptList

    RETURN
        i.id AS archiveId,
        f.id AS currentFileId,
        [
            item IN withConceptList + hasConceptList
            WHERE item IS NOT NULL
        ] AS conceptList
`;

export const getChildrenCypher = `
    MATCH (:Archive { id: $parentId })-[r:CONTAINS]->(i:Archive)
    WHERE i.id IN $archiveIdList
    AND ${isActiveContains("r")}

    OPTIONAL MATCH (i)-[:DISPLAY_AS]->(f:File)

    OPTIONAL MATCH ${matchValueConcept("i", "s", "cp")}

    WITH i, f, r.position AS position,
        collect(DISTINCT
            CASE
                WHEN cp IS NOT NULL
                THEN {conceptId: cp.id, type: s.type}
            END
        ) AS withConceptList

    OPTIONAL MATCH ${matchDirectConcept("i", "c")}

    WITH i, f, position, withConceptList,
        collect(DISTINCT
            CASE
                WHEN c IS NOT NULL
                THEN {conceptId: c.id, type: null}
            END
        ) AS hasConceptList

    OPTIONAL MATCH (i)-[relationship:CONTAINS]->(child:Archive)
    WHERE ${isActiveContains("relationship")}

    WITH i, f, position, withConceptList, hasConceptList,
        count(DISTINCT child) AS count

    RETURN
        i.id AS archiveId,
        f.id AS currentFileId,
        count,
        [
            item IN withConceptList + hasConceptList
            WHERE item IS NOT NULL
        ] AS conceptList
    ORDER BY position ASC, archiveId ASC
`;

export const getTrashChildrenCypher = `
    MATCH (parent:Archive { id: $parentId })

    WHERE
        parent.id IN $selectedArchiveIdList
        OR EXISTS {
            MATCH path = (entry:Archive)-[:CONTAINS*1..]->(parent)
            WHERE entry.id IN $selectedArchiveIdList
            AND ALL(
                relationship IN relationships(path)
                WHERE relationship.deletionId = $deletionId
            )
        }

    CALL (parent) {
        MATCH (parent)-[r:CONTAINS]->(archive:Archive)
        WHERE r.deletionId = $deletionId

        RETURN count(DISTINCT archive) AS total
    }

    CALL (parent) {
        MATCH (parent)-[r:CONTAINS]->(archive:Archive)
        WHERE r.deletionId = $deletionId

        WITH archive, r.position AS position
        ORDER BY position ASC, archive.id ASC
        SKIP $skip
        LIMIT $pageSize

        RETURN collect(archive.id) AS archiveIdList
    }

    RETURN
        total,
        archiveIdList
`;

export const getArchiveDeletionCountCypher = `
    UNWIND $deletionIdList AS deletionId

    OPTIONAL MATCH ()-[r:CONTAINS]->(archive:Archive)
    WHERE r.deletionId = deletionId

    AND NOT EXISTS {
        MATCH ()-[activeRelationship:CONTAINS]->(archive)
        WHERE ${isActiveContains("activeRelationship")}
    }

    RETURN
        deletionId,
        count(DISTINCT archive) AS affectedArchiveCount
`;
