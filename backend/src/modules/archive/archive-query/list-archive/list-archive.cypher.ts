import {
    getArchiveTypeExpression,
    isActiveContains,
    isVisibleArchive,
    matchRoot,
} from "#app/modules/graph/cypher/archive.js";
import {
    projectArchiveConceptIdList,
    projectArchiveConceptList,
} from "#app/modules/graph/cypher/archive-concept.js";
import { projectArchiveCurrentFile } from "#app/modules/graph/cypher/archive-file.js";
import { isActiveNode } from "#app/modules/graph/cypher/node.js";
import { isCurrentState } from "#app/modules/graph/cypher/state.js";

import type { ListArchiveQuery } from "./list-archive.request-schema.js";
import type { ArchiveSortPlan } from "./list-archive.sort-plan.js";

const archiveTypeExpression = getArchiveTypeExpression("i");

function createConceptFilterClause(
    conceptFilter: ListArchiveQuery["conceptFilter"],
) {
    const hasAnd = Boolean(conceptFilter?.and?.length);
    const hasOr = Boolean(conceptFilter?.or?.length);
    const hasNot = Boolean(conceptFilter?.not?.length);

    if (!hasAnd && !hasOr && !hasNot) {
        return "";
    }

    return `
        WITH i, r, state,
            ${projectArchiveConceptIdList("i")} AS conceptIdList

        WHERE all(
            ids IN $conditionMap.and
            WHERE any(id IN ids WHERE id IN conceptIdList)
        )
            AND (
                size($conditionMap.or) = 0
                OR any(
                    ids IN $conditionMap.or
                    WHERE any(id IN ids WHERE id IN conceptIdList)
                )
            )
            AND none(
                ids IN $conditionMap.not
                WHERE any(id IN ids WHERE id IN conceptIdList)
            )
    `;
}

function createFilteredMatch(conceptFilter: ListArchiveQuery["conceptFilter"]) {
    return `
        MATCH (scopeNode)-[r:CONTAINS]->(i:Archive)

        WHERE ${isActiveContains("r")}
            AND ${isActiveNode("i")}
            AND (
                size($archiveType) = 0
                OR ${archiveTypeExpression} IN $archiveType
            )

        MATCH (i)-[h:HAS_STATE]->(state:EntityState)

        WHERE ${isCurrentState("h")}
            AND (
                $search = ''
                OR toLower(state.name) CONTAINS toLower($search)
            )

        ${createConceptFilterClause(conceptFilter)}
    `;
}

export function getArchiveStructureCypher(
    { scope, include, conceptFilter }: ListArchiveQuery,
    sortPlan: ArchiveSortPlan,
    firstPage: boolean,
) {
    const includeFile = include.currentFile || include.currentFileFormat;

    const includeConcept = include.conceptList || include.conceptCount;

    const filteredMatch = createFilteredMatch(conceptFilter);

    const scopeMatch =
        scope.type === "ROOT"
            ? matchRoot("scopeNode")
            : `
                MATCH (scopeNode:Archive {id: $parentId})

                WHERE ${isVisibleArchive(
                    "scopeNode",
                    "scopeOwner",
                    "scopePlacement",
                )}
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

            ${
                includeFile
                    ? projectArchiveCurrentFile("i", "currentFileId")
                    : ""
            }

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
                    ${includeConcept ? projectArchiveConceptList("i") : "[]"},

                cursorValueList: [
                    ${sortPlan.cursorProjectionList.join(", ")}
                ]
            }) AS archiveList
        }

        RETURN total, archiveList
    `;
}
