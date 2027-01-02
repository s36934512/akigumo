import {
    isVisibleStatement,
    isVisibleConcept,
} from "#app/modules/graph/cypher/concept.js";

export const getNeighborsCypher = `
    MATCH (c:Concept) WHERE c.id IN $conceptIdList AND ${isVisibleConcept("c", "cState")}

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
    WHERE ${isVisibleStatement("s", { key: "k", keyState: "ks", value: "v", valueState: "vs" })}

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
        AND ${isVisibleStatement("s", { key: "k", keyState: "ks", value: "v", valueState: "vs" })}

    CALL (s) {
        MATCH (subject:Concept)-[:WITH]->(s)
        WHERE ${isVisibleConcept("subject", "subjectState")}

        RETURN
            subject.id AS conceptId,
            'SUBJECT' AS role

        UNION

        MATCH (s)-[:WITH]->(value:Concept)
        WHERE ${isVisibleConcept("value", "valueState")}

        RETURN
            value.id AS conceptId,
            'VALUE' AS role

        UNION

        MATCH (s)-[:ABOUT_KEY]->(key:Concept)
        WHERE ${isVisibleConcept("key", "keyState")}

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
