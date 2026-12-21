const rootFilter = `
    MATCH (c:Concept)
    WHERE ($showDeleted OR NOT c:Delete)
        AND NOT EXISTS {
            MATCH (c)-[:WITH]-(s:Statement)
            WHERE s.validTo IS NULL AND ($showDeleted OR NOT s:Delete)
        }
`;

const hasKeyStatement = `EXISTS {
    MATCH (s:Statement)-[:ABOUT_KEY]->(c)
    WHERE s.validTo IS NULL AND ($showDeleted OR NOT s:Delete)
}`;

const isolatedFilter = `${rootFilter} AND NOT ${hasKeyStatement}`;
const keyOnlyFilter = `${rootFilter} AND ${hasKeyStatement}`;

const page = `
    RETURN c.id AS id
    ORDER BY c.createdTime DESC, c.id ASC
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
