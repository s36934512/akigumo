import {
    isActiveContains,
    matchRoot,
} from "#app/modules/graph/cypher/archive.js";
import { hasArchiveConcept } from "#app/modules/graph/cypher/concept.js";

import type { ListArchiveQuery } from "./list-archive.request-schema.js";
import type { ArchiveSortPlan } from "./list-archive.sort-plan.js";

const matches = hasArchiveConcept("i", "s", "c", {
    idList: "ids",
});

const archiveTypeExpression = `
    CASE
        WHEN i:FileContainer THEN 'FILE_CONTAINER'
        ELSE 'ARCHIVE'
    END
`;

const filteredMatch = `
    MATCH (scopeNode)-[r:CONTAINS]->(i:Archive)
    WHERE ${isActiveContains("r")}
        AND NOT i:Delete
        AND (
            size($archiveType) = 0
            OR ${archiveTypeExpression} IN $archiveType
        )
        AND all(ids IN $conditionMap.and WHERE ${matches})
        AND (
            size($conditionMap.or) = 0
            OR any(ids IN $conditionMap.or WHERE ${matches})
        )
        AND none(ids IN $conditionMap.not WHERE ${matches})

    MATCH (i)-[h:HAS_STATE]->(state:EntityState)
    WHERE h.validToRevision IS NULL
        AND (
            $search = ''
            OR toLower(state.name) CONTAINS toLower($search)
        )
`;

const concepts = `
    COLLECT {
        MATCH (i)-[:HAS_CONCEPT]->(c:Concept)
        WHERE NOT c:Delete
        RETURN {
            conceptId: c.id,
            type: null
        } AS item

        UNION

        MATCH (i)-[:WITH]->(s:Statement)-[role:WITH|ABOUT_KEY]->(c:Concept)
        WHERE NOT s:Delete AND NOT c:Delete
        RETURN {
            conceptId: c.id,
            type: CASE
                WHEN type(role) = 'WITH' THEN s.type
            END
        } AS item
    }
`;

export const currentFileProjection = `
    CALL (i) {
        OPTIONAL MATCH (i)-[cover:COVER]->(target:Archive:FileContainer)
        WHERE cover.validToRevision IS NULL
            AND NOT target:Delete
            AND NOT i:FileContainer

        WITH CASE
            WHEN i:FileContainer THEN i
            ELSE target
        END AS container

        OPTIONAL MATCH (container)-[d:DISPLAY_AS]->(f:File)
        WHERE d.validToRevision IS NULL
            AND d.deletedAt IS NULL

        RETURN f.id AS currentFileId
    }
`;

export function getArchiveStructureCypher(
    { scope, include }: ListArchiveQuery,
    sortPlan: ArchiveSortPlan,
    firstPage: boolean,
) {
    const includeFile = include.currentFile || include.currentFileFormat;

    const includeConcept = include.conceptList || include.conceptCount;

    const scopeMatch =
        scope.type === "ROOT"
            ? matchRoot("scopeNode")
            : `
                MATCH (scopeNode:Archive {id: $parentId})
                WHERE NOT scopeNode:Delete
                    AND NOT scopeNode:FileContainer
            `;

    const totalQuery = firstPage
        ? `
            CALL (scopeNode) {
                ${filteredMatch}
                RETURN count(i) AS total
            }
        `
        : "WITH scopeNode, null AS total";

    return `
        ${scopeMatch}

        ${totalQuery}

        CALL (scopeNode) {
            ${filteredMatch}

            WITH i, r, state
            ${firstPage ? "" : `WHERE ${sortPlan.cursorPredicate}`}

            ORDER BY ${sortPlan.orderByClause}
            LIMIT $fetchLimit

            ${includeFile ? currentFileProjection : ""}

            WITH i, r, state
                ${includeFile ? ", currentFileId" : ""}

            ORDER BY ${sortPlan.orderByClause}

            RETURN collect({
                archiveId: i.id,
                stateId: state.id,
                type: ${archiveTypeExpression},
                createdAt: i.createdAt,

                placementId: r.placementId,
                position: r.position,

                currentFileId:
                    ${includeFile ? "currentFileId" : "null"},

                conceptList:
                    ${includeConcept ? concepts : "[]"},

                cursorValueList: [
                    ${sortPlan.cursorProjectionList.join(", ")}
                ]
            }) AS archiveList
        }

        RETURN total, archiveList
    `;
}
