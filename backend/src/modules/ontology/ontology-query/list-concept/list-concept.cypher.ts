import { isActiveNode } from "#app/modules/graph/cypher/node.js";
import { isCurrentState } from "#app/modules/graph/cypher/state.js";

import type { ConceptQuery } from "../ontology-query.schema.js";

const sortFieldMap = {
    name: "s.name",
    createdAt: "c.createdAt",
    updatedAt: "s.createdAt",
} as const;

const filteredMatch = `
    MATCH (c:Concept)-[h:HAS_STATE]->(s:EntityState)
    WHERE ${isActiveNode("c")}
        AND ${isCurrentState("h")}
        AND (
            $conceptIdList IS NULL
            OR c.id IN $conceptIdList
        )
        AND (
            $search = ''
            OR toLower(s.name) CONTAINS toLower($search)
            OR (
                $includeEquivalent
                AND EXISTS {
                    MATCH (c)-[:MEMBER_OF]->(:EquivalenceGroup)
                        <-[:MEMBER_OF]-(m:Concept)
                        -[mh:HAS_STATE]->(ms:EntityState)

                    WHERE ${isActiveNode("m")}
                        AND ${isCurrentState("mh")}
                        AND toLower(ms.name)
                            CONTAINS toLower($search)
                }
            )
        )
`;

function createOrderByClause(sort: ConceptQuery["sort"]) {
    const sortList = sort?.length
        ? sort
        : [{ field: "name", direction: "asc" } as const];

    return [
        ...sortList.map(({ field, direction }) => {
            const expression = sortFieldMap[field];

            return `${expression} ${direction === "desc" ? "DESC" : "ASC"}`;
        }),
        "c.id ASC",
    ].join(", ");
}

export function getConceptListCypher(sort: ConceptQuery["sort"]) {
    const orderByClause = createOrderByClause(sort);

    return `
        CALL () {
            ${filteredMatch}

            RETURN count(c) AS total
        }

        CALL () {
            ${filteredMatch}

            WITH c, s
            ORDER BY ${orderByClause}
            SKIP $offset
            LIMIT $pageSize

            RETURN collect({
                id: c.id,
                stateId: s.id,
                createdAt: c.createdAt
            }) AS page
        }

        RETURN total, page
    `;
}
