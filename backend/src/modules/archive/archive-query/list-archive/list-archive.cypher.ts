import type { ArchiveStructureQuery } from "./list-archive.input.js";
import type { ArchiveSortPlan } from "./list-archive.sort-plan.js";

const getMatchCypher = `
    MATCH (scopeNode)-[r:CONTAINS]->(i:Archive)
`;

function getScopeNodeCypher(scope: ArchiveStructureQuery["scope"]) {
    switch (scope.type) {
        case "ROOT":
            return `
                WITH root, root AS scopeNode
            `;

        case "PARENT":
            return `
                MATCH (scopeNode:Archive { id: $parentId })
            `;
    }
}

function getWhereCypher() {
    const matches = `(EXISTS {
        MATCH (i)-[:HAS_CONCEPT]->(c:Concept)
        WHERE c.id IN ids AND ($showDeleted OR NOT c:Delete)
    } OR EXISTS {
        MATCH (i)-[:WITH]->(s:Statement)-[:WITH|ABOUT_KEY]->(c:Concept)
        WHERE c.id IN ids AND ($showDeleted OR (NOT s:Delete AND NOT c:Delete))
    })`;
    return `
        WHERE
            ($showDeleted OR r.deletedAt IS NULL)
            AND all(ids IN $conditionMap.and WHERE ${matches})
            AND (size($conditionMap.or)=0 OR any(ids IN $conditionMap.or WHERE ${matches}))
            AND none(ids IN $conditionMap.not WHERE ${matches})
            AND (
                size($archiveType) = 0
                OR any(label IN labels(i) WHERE label IN $archiveType)
            )
            AND (
                $search = ""
                OR toLower(i.name) CONTAINS toLower($search)
            )
    `;
}

function getConceptCypher(include: ArchiveStructureQuery["include"]) {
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

function getScopeCypher(scope: ArchiveStructureQuery["scope"]) {
    return `
        MATCH (root:Root { singletonKey: "ROOT" })
        ${getScopeNodeCypher(scope)}
    `;
}

export function getArchiveRevisionCypher(
    scope: ArchiveStructureQuery["scope"],
) {
    return `
        ${getScopeCypher(scope)}
        RETURN coalesce(scopeNode._collectionRevision, 1) AS collectionRevision,
               coalesce(root._archiveDataRevision, 1) AS archiveDataRevision
    `;
}

export function getArchiveStructureCypher({
    scope,
    include,
    includeTotal,
    sortPlan,
}: {
    scope: ArchiveStructureQuery["scope"];
    include: ArchiveStructureQuery["include"];
    includeTotal: boolean;
    sortPlan: ArchiveSortPlan;
}) {
    const filteredMatch = `${getMatchCypher} ${getWhereCypher()}`;
    const totalPart = includeTotal
        ? `CALL (scopeNode) {
            ${filteredMatch}
            RETURN count(DISTINCT i.id) AS total
        }`
        : "WITH scopeNode, null AS total";

    const includePart = [
        include.conceptList || include.conceptCount
            ? getConceptCypher(include)
            : null,
    ].filter((part): part is string => part !== null);

    const archiveFieldList = [
        "archiveId: i.id",
        "position: r.position",
        "deletionId: r.deletionId",
        "deletedAt: r.deletedAt",

        include.currentFile
            ? `
                currentFileId:
                    [(i)-[:DISPLAY_AS]->(f:File) | f.id][0]
            `
            : null,

        include.conceptList ? "conceptList: conceptList" : null,

        include.conceptCount ? "conceptCount: conceptCount" : null,

        `
            cursorValueList: [
                ${sortPlan.cursorProjectionList.join(",\n")}
            ]
        `,
    ].filter((part): part is string => part !== null);

    // Pick the same placement before NEXT and PREVIOUS. Only duplicate
    // relationships need a second sort, independent of the list order.
    return `
        ${getScopeCypher(scope)}
        ${totalPart}

        CALL (scopeNode) {
            ${filteredMatch}

            WITH i, collect(r) AS placementList
            WITH i, CASE WHEN size(placementList) = 1 THEN placementList[0]
                ELSE head(COLLECT {
                    UNWIND placementList AS placement
                    RETURN placement
                    ORDER BY placement.deletedAt IS NOT NULL, placement.position,
                             placement.deletedAt, placement.deletionId
                    LIMIT 1
                })
            END AS r
            WHERE NOT $hasCursor OR (${sortPlan.cursorPredicate})
            ORDER BY ${sortPlan.orderByClause}
            LIMIT $fetchLimit

            ${includePart.join("\n")}

            WITH * ORDER BY ${sortPlan.orderByClause}
            RETURN collect({
                ${archiveFieldList.join(",\n")}
            }) AS archiveList
        }

        RETURN total, archiveList
    `;
}
