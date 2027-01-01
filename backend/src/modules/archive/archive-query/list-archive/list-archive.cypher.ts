import {
    isActiveContains,
    isVisibleArchive,
    matchRoot,
} from "#app/modules/graph/cypher/archive.js";
import {
    hasArchiveConcept,
    isVisibleConcept,
    isVisibleStatement,
    matchDirectConcept,
    matchStatementConcept,
} from "#app/modules/graph/cypher/concept.js";
import { isActiveNode } from "#app/modules/graph/cypher/node.js";

import type { ListArchiveQuery } from "./list-archive.request-schema.js";
import type { ArchiveSortPlan } from "./list-archive.sort-plan.js";

const matches = hasArchiveConcept(
    "i",
    "s",
    "c",
    { idList: "ids" },
    {
        conceptState: "ch",
        key: "key",
        keyState: "keyState",
        value: "value",
        valueState: "valueState",
    },
);

const archiveTypeExpression = `
    CASE
        WHEN i:FileContainer THEN 'FILE_CONTAINER'
        ELSE 'ARCHIVE'
    END
`;

const filteredMatch = `
    MATCH (scopeNode)-[r:CONTAINS]->(i:Archive)
    WHERE ${isActiveContains("r")}
        AND ${isActiveNode("i")}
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
        MATCH ${matchStatementConcept("i", "s", "c")}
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
        } AS item

        UNION

        MATCH ${matchDirectConcept("i", "c")}
        WHERE ${isVisibleConcept("c", "ch")}

        RETURN {
            conceptId: c.id,
            type: null
        } AS item
    }
`;

export const currentFileProjection = `
    CALL (i) {
        OPTIONAL MATCH (i)-[cover:COVER]->(target:Archive:FileContainer)
        WHERE NOT i:FileContainer
            AND ${isVisibleArchive("target", "owner", "edge")}
            AND cover.validToRevision IS NULL
            AND cover.deletedAt IS NULL

        WITH i, target, cover
        ORDER BY cover.position, target.id
        LIMIT 1

        WITH CASE
            WHEN i:FileContainer THEN i
            ELSE target
        END AS container

        OPTIONAL MATCH (container)-[d:DISPLAY_AS]->(f:File)
        WHERE d.validToRevision IS NULL
            AND d.deletedAt IS NULL

        WITH f
        ORDER BY f.id
        LIMIT 1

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
                WHERE ${isActiveNode("scopeNode")}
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
