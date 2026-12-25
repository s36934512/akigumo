export const query = `
    MATCH (c:Concept) WHERE c.id IN $conceptIdList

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
    WHERE EXISTS {
        MATCH (parent)-[r:CONTAINS]->(archive)
        WHERE (parent:Archive OR (parent:Root AND parent.singletonKey = "ROOT"))
            AND ($showDeleted OR r.deletedAt IS NULL)
    }

    WITH archive ORDER BY archive.id
    RETURN collect(archive.id) AS archiveList
`;
