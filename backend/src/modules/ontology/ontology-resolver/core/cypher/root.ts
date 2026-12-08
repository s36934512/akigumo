const conceptFilter = `
    ($showDeleted = true OR NOT c:Delete)
`;

export const getIsolatedConceptListCypher = `
    MATCH (c:Concept)
    WHERE ${conceptFilter}
        AND NOT EXISTS {
            MATCH (c)-[:WITH]-(:Statement)
        }
        AND NOT EXISTS {
            MATCH (:Statement)-[:ABOUT_KEY]->(c)
        }

    RETURN
        c.id AS id

    ORDER BY c.createdTime DESC, c.id ASC
    SKIP $skip
    LIMIT $pageSize
`;

export const countIsolatedConceptCypher = `
    MATCH (c:Concept)
    WHERE ${conceptFilter}
        AND NOT EXISTS {
            MATCH (c)-[:WITH]-(:Statement)
        }
        AND NOT EXISTS {
            MATCH (:Statement)-[:ABOUT_KEY]->(c)
        }

    RETURN count(c) AS total
`;

export const getKeyOnlyConceptListCypher = `
    MATCH (c:Concept)
    WHERE ${conceptFilter}
        AND EXISTS {
            MATCH (:Statement)-[:ABOUT_KEY]->(c)
        }
        AND NOT EXISTS {
            MATCH (c)-[:WITH]-(:Statement)
        }

    RETURN
        c.id AS id

    ORDER BY c.createdTime DESC, c.id ASC
    SKIP $skip
    LIMIT $pageSize
`;

export const countKeyOnlyConceptCypher = `
    MATCH (c:Concept)
    WHERE ${conceptFilter}
        AND EXISTS {
            MATCH (:Statement)-[:ABOUT_KEY]->(c)
        }
        AND NOT EXISTS {
            MATCH (c)-[:WITH]-(:Statement)
        }

    RETURN count(c) AS total
`;
