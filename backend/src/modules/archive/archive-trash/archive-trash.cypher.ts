import { isActiveContains } from "#app/modules/graph/cypher/archive.js";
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
