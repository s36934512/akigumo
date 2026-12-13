import type { ArchiveStructureQuery } from "./input.js";
import type { ArchiveSortPlan } from "./sort-plan.js";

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
    return `
        WHERE
            ($showDeleted OR r.deletedAt IS NULL)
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

export function getArchiveStructureCypher({
    scope,
    include,
    sortPlan,
}: {
    scope: ArchiveStructureQuery["scope"];
    include: ArchiveStructureQuery["include"];
    sortPlan: ArchiveSortPlan;
}) {
    const scopeNodePart = getScopeNodeCypher(scope);
    const wherePart = getWhereCypher();

    // id 是 Sort Plan 自動追加的最後一個排序欄位，
    // 不需要將 id 本身放入 cursorValueList。
    const cursorValueExpressionList = sortPlan.sortPlanList
        .slice(0, -1)
        .map((item) => item.expression);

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
                ${cursorValueExpressionList.join(",\n")}
            ]
        `,
    ].filter((part): part is string => part !== null);

    return `
        MATCH (root:Root { singletonKey: "ROOT" })

        ${scopeNodePart}

        CALL (scopeNode) {
            ${getMatchCypher}

            ${wherePart}

            RETURN count(DISTINCT i.id) AS total
        }

        CALL (scopeNode) {
            ${getMatchCypher}

            ${wherePart}

            WITH DISTINCT i, r

            WHERE
                NOT $hasCursor
                OR (
                    ${sortPlan.cursorPredicate}
                )

            ORDER BY
                ${sortPlan.orderByClause}

            LIMIT $fetchLimit

            ${includePart.join("\n")}

            RETURN collect({
                ${archiveFieldList.join(",\n")}
            }) AS archiveList
        }

        RETURN
            total,
            scopeNode._collectionRevision AS collectionRevision,
            root._archiveDataRevision AS archiveDataRevision,
            archiveList
    `;
}
