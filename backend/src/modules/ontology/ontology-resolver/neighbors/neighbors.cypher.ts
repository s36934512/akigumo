export const getNeighborsCypher = `
    MATCH (c:Concept) WHERE c.id IN $conceptIdList AND ($showDeleted OR NOT c:Delete)

    CALL (c) {
        MATCH (c)-[:WITH]->(s:Statement)
        RETURN s

        UNION

        MATCH (c)<-[:WITH]-(s:Statement)
        RETURN s

        UNION

        MATCH (s:Statement)-[:ABOUT_KEY]->(c)
        RETURN s
    }

    WITH DISTINCT s
    WHERE s.validTo IS NULL AND ($showDeleted = true OR NOT s:Delete)

    WITH
        s,
        split(s.id, '-') AS partList

    WITH
        s,
        toInteger(partList[0]) AS outboxId,
        CASE WHEN size(partList) > 1
            THEN toInteger(partList[1])
            ELSE -1
        END AS firstIndex,
        CASE WHEN size(partList) > 2
            THEN toInteger(partList[2])
            ELSE -1
        END AS secondIndex

    WHERE $cursorOutboxId IS NULL
       OR outboxId > $cursorOutboxId
       OR (
           outboxId = $cursorOutboxId
           AND firstIndex > $cursorFirstIndex
       )
       OR (
           outboxId = $cursorOutboxId
           AND firstIndex = $cursorFirstIndex
           AND secondIndex > $cursorSecondIndex
       )

    ORDER BY outboxId, firstIndex, secondIndex
    LIMIT $limitPlusOne

    RETURN s.id AS id
`;

export const getStatementParticipantCypher = `
    MATCH (s:Statement)
    WHERE s.id IN $statementIdList
        AND s.validTo IS NULL
        AND ($showDeleted = true OR NOT s:Delete)

    CALL (s) {
        MATCH (subject:Concept)-[:WITH]->(s)
        WHERE $showDeleted = true OR NOT subject:Delete

        RETURN
            subject.id AS conceptId,
            'SUBJECT' AS role

        UNION

        MATCH (s)-[:WITH]->(value:Concept)
        WHERE $showDeleted = true OR NOT value:Delete

        RETURN
            value.id AS conceptId,
            'VALUE' AS role

        UNION

        MATCH (s)-[:ABOUT_KEY]->(key:Concept)
        WHERE $showDeleted = true OR NOT key:Delete

        RETURN
            key.id AS conceptId,
            'KEY' AS role
    }

    RETURN
        s.id AS statementId,
        s.type AS type,
        collect({
            conceptId: conceptId,
            role: role
        }) AS participantList

    ORDER BY s.id ASC
`;
