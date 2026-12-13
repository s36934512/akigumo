import type { ArchiveQuery } from "../../api/schema.js";

const getRootMatchCypher = `
    MATCH (:Root {singletonKey: "ROOT"})-[r:CONTAINS]->(i:Archive)
`;

const getChildrenMatchCypher = `
    MATCH (:Archive { id: $parentId })-[r:CONTAINS]->(i:Archive)
`;

function getConceptCypher(include: ArchiveQuery["include"]) {
    const returnFieldList = [
        include.conceptList ? "conceptList" : null,
        include.conceptCount
            ? `
                size(coll.distinct(
                    [item IN conceptList | item.conceptId]
                )) AS conceptCount
            `
            : null,
    ].filter((part): part is string => part !== null);

    return `
        CALL (i) {
            OPTIONAL MATCH (i)-[:WITH]->(s)-[:WITH]->(cp:Concept)
            WHERE $showDeleted
                OR (NOT s:Delete AND NOT cp:Delete)

            OPTIONAL MATCH (s)-[:ABOUT_KEY]->(kc:Concept)
            WHERE $showDeleted
                OR NOT kc:Delete

            WITH i,
                collect(DISTINCT
                    CASE
                        WHEN cp IS NOT NULL
                        THEN {
                            conceptId: cp.id,
                            type: s.type
                        }
                    END
                ) AS valueConceptList,
                collect(DISTINCT
                    CASE
                        WHEN kc IS NOT NULL
                        THEN {
                            conceptId: kc.id,
                            type: null
                        }
                    END
                ) AS keyConceptList

            WITH i,
                valueConceptList + keyConceptList AS withConceptList

            OPTIONAL MATCH (i)-[:HAS_CONCEPT]->(c:Concept)
            WHERE $showDeleted OR NOT c:Delete

            WITH withConceptList,
                collect(DISTINCT
                    CASE
                        WHEN c IS NOT NULL
                        THEN {
                            conceptId: c.id,
                            type: null
                        }
                    END
                ) AS hasConceptList

            WITH withConceptList + hasConceptList AS conceptList

            RETURN
                ${returnFieldList.join(",\n")}
        }
    `;
}

export function getArchiveStructureCypher({
    scope,
    include,
}: {
    scope: ArchiveQuery["scope"];
    include: ArchiveQuery["include"];
}) {
    // MATCH
    const matchPart = [
        scope.type === "ROOT" ? getRootMatchCypher : getChildrenMatchCypher,
    ];

    // WHERE
    const wherePart = `
        WHERE
            ($showDeleted OR r.deletedAt IS NULL)
            AND (
                size($archiveType) = 0
                OR any(label IN labels(i) WHERE label IN $archiveType)
            )
    `;

    // OPTIONAL INCLUDE
    const includePart = [
        include.conceptList || include.conceptCount
            ? getConceptCypher(include)
            : null,
    ].filter((part): part is string => part !== null);

    // RETURN
    const returnFieldList = [
        "i.id AS archiveId",
        "r.position AS position",
        "r.deletionId AS deletionId",
        "r.deletedAt AS deletedAt",
        include.currentFile
            ? "[(i)-[:DISPLAY_AS]->(f:File) | f.id][0] AS currentFileId"
            : null,
        include.conceptList ? "conceptList" : null,
        include.conceptCount ? "conceptCount" : null,
    ].filter((part): part is string => part !== null);

    const returnPart = `
        RETURN
            ${returnFieldList.join(",\n")}

        ORDER BY position ASC, archiveId ASC
    `;

    // COMPOSE QUERY
    const queryPart = [...matchPart, wherePart, ...includePart, returnPart];

    return queryPart.filter((part) => part.trim().length > 0).join("\n");
}
