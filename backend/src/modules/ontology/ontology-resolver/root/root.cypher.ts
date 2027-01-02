import {
    isVisibleStatement,
    isVisibleConcept,
} from "#app/modules/graph/cypher/concept.js";

const rootFilter = `
    MATCH (c:Concept)
    WHERE ${isVisibleConcept("c", "cState")}
        AND NOT EXISTS {
            MATCH (c)-[:WITH]-(s:Statement)
            WHERE ${isVisibleStatement("s", { key: "k", keyState: "ks", value: "v", valueState: "vs" })}
        }
`;

const hasKeyStatement = `EXISTS {
    MATCH (s:Statement)-[:ABOUT_KEY]->(c)
    WHERE ${isVisibleStatement("s", { key: "k", keyState: "ks", value: "v", valueState: "vs" })}
}`;

const isolatedFilter = `${rootFilter} AND NOT ${hasKeyStatement}`;
const keyOnlyFilter = `${rootFilter} AND ${hasKeyStatement}`;

const page = `
    RETURN c.id AS id
    ORDER BY c.createdAt DESC, c.id ASC
    SKIP $skip
    LIMIT $pageSize
`;

export const getIsolatedConceptListCypher = `${isolatedFilter} ${page}`;
export const getKeyOnlyConceptListCypher = `${keyOnlyFilter} ${page}`;

export const countIsolatedConceptCypher = `
    ${isolatedFilter}
    RETURN count(c) AS total
`;

export const countKeyOnlyConceptCypher = `
    ${keyOnlyFilter}
    RETURN count(c) AS total
`;
