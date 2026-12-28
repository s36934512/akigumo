import {
    hasArchivePlacement,
    isActiveContains,
} from "#app/modules/graph/cypher/archive.js";
import {
    matchDirectConcept,
    matchValueConcept,
} from "#app/modules/graph/cypher/concept.js";

export const query = `
    UNWIND $archiveList AS item
    MATCH (a:Archive { id: item.archiveId })

    WHERE ${hasArchivePlacement("a", "parent", "r")}
        OR (
            item.showDeleted
            AND ${hasArchivePlacement("a", "parent", "r", "deleted")}
            AND NOT ${hasArchivePlacement("a", "parent", "r")}
        )

    OPTIONAL MATCH (a)-[:DISPLAY_AS]->(f:File)

    OPTIONAL MATCH ${matchValueConcept("a", "s", "cp")}
    WHERE NOT s:Delete AND NOT cp:Delete

    WITH a, f,
        collect(DISTINCT
            CASE
                WHEN cp IS NOT NULL
                THEN {conceptId: cp.id, type: s.type}
            END
        ) AS withConceptList

    OPTIONAL MATCH ${matchDirectConcept("a", "c")}
    WHERE NOT c:Delete

    WITH a, f, withConceptList,
        collect(DISTINCT
            CASE
                WHEN c IS NOT NULL
                THEN {conceptId: c.id, type: null}
            END
        ) AS hasConceptList

    RETURN
        a.id AS archiveId,
        f.id AS currentFileId,
        COLLECT {
            MATCH (a:FileContainer)-[edge:CONTAINS]->(original:File)
            WHERE ${isActiveContains("edge")} AND NOT EXISTS { (:File)-[:DERIVED]->(original) }
            WITH original, coalesce(original = f, false) OR EXISTS { (original)-[:DERIVED]->(f) } AS current
            ORDER BY current DESC, original.createdAt DESC, original.id
            RETURN {fileId:original.id,name:original.originalName,current:current}
        } AS versionList,
        [
            item IN withConceptList + hasConceptList
            WHERE item IS NOT NULL
        ] AS conceptList
`;
