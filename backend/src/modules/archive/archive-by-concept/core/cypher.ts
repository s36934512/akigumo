export const query = `
    MATCH (c:Concept { id: $conceptId })

    OPTIONAL MATCH (a1:Archive)-[:WITH]->(s1)-[:WITH]->(c)
    WHERE NOT s1:Delete

    WITH c, collect(DISTINCT a1) AS withArchiveList

    OPTIONAL MATCH (a2:Archive)-[:WITH]->(s2)-[:ABOUT_KEY]->(c)
    WHERE NOT s2:Delete

    WITH c, withArchiveList,
        collect(DISTINCT a2) AS keyArchiveList

    OPTIONAL MATCH (a3:Archive)-[:HAS_CONCEPT]->(c)
    WHERE NOT a3:Delete

    WITH withArchiveList, keyArchiveList,
        collect(DISTINCT a3) AS hasConceptList

    WITH withArchiveList + keyArchiveList + hasConceptList AS candidateArchiveList

    UNWIND candidateArchiveList AS archive

    WITH DISTINCT archive
    WHERE archive IS NOT NULL

    AND (
        EXISTS {
            MATCH (:Archive)-[r:CONTAINS]->(archive)
            WHERE r.deletedAt IS NULL
        }
        OR (
        $showDeleted
        AND EXISTS {
            MATCH (:Archive)-[r:CONTAINS]->(archive)
            WHERE r.deletedAt IS NOT NULL
        }
        AND NOT EXISTS {
            MATCH (:Archive)-[r:CONTAINS]->(archive)
            WHERE r.deletedAt IS NULL
        }
    )

    RETURN collect(archive.id) AS archiveList
`;
