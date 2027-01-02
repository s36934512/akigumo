import { isVisibleArchive } from "../../graph/cypher/archive.js";
import {
    isVisibleConcept,
    isVisibleStatement,
} from "../../graph/cypher/concept.js";
export const cypherQuery = `
    MATCH (concept:Concept) WHERE concept.id IN $conceptIdList AND ${isVisibleConcept("concept", "cs")}

    CALL (concept) {
        OPTIONAL MATCH (concept)-[:WITH]->(subjectStatement:Statement)
        WITH collect(DISTINCT subjectStatement) AS subjectStatementList

        OPTIONAL MATCH (keyStatement:Statement)-[:ABOUT_KEY]->(concept)
        WITH
            subjectStatementList,
            collect(DISTINCT keyStatement) AS keyStatementList

        OPTIONAL MATCH (valueStatement:Statement)-[:WITH]->(concept)
        WITH
            subjectStatementList,
            keyStatementList,
            collect(DISTINCT valueStatement) AS valueStatementList

        WITH
            subjectStatementList
            + keyStatementList
            + valueStatementList AS statementList

        UNWIND statementList AS statement

        WITH DISTINCT statement
        WHERE statement IS NOT NULL AND ${isVisibleStatement("statement", { key: "k", keyState: "ks", value: "v", valueState: "vs" })}

        OPTIONAL MATCH (subjectEntity)-[:WITH]->(statement)
        WHERE (subjectEntity:Concept AND ${isVisibleConcept("subjectEntity", "ss")}) OR (subjectEntity:Archive AND ${isVisibleArchive("subjectEntity", "parent", "edge")})

        WITH
            statement,
            collect(
                DISTINCT CASE
                    WHEN subjectEntity IS NULL THEN null
                    ELSE {
                        id: subjectEntity.id,
                        entityType: CASE
                            WHEN subjectEntity:Concept THEN "CONCEPT"
                            ELSE "ARCHIVE"
                        END
                    }
                END
            ) AS subjectEntityList

        WHERE size(subjectEntityList) > 0

        OPTIONAL MATCH (statement)-[:WITH]->(valueConcept:Concept) WHERE ${isVisibleConcept("valueConcept", "vc")}

        WITH
            statement,
            subjectEntityList,
            collect(
                DISTINCT CASE
                    WHEN valueConcept IS NULL THEN null
                    ELSE {
                        id: valueConcept.id,
                        entityType: "CONCEPT"
                    }
                END
            ) AS valueEntityList

        OPTIONAL MATCH (statement)-[:ABOUT_KEY]->(keyConcept:Concept)

        WITH
            statement,
            subjectEntityList,
            valueEntityList,
            collect(DISTINCT keyConcept.id) AS keyConceptIdList

        RETURN collect({
            id: coalesce(statement.id, elementId(statement)),
            type: coalesce(statement.type, ""),
            keyConceptId: head(keyConceptIdList),
            subject: head(subjectEntityList),
            valueList: valueEntityList
        }) AS statementList
    }

    CALL (concept) {
        OPTIONAL MATCH (concept)-[relationship]-(relatedEntity)
        WHERE (relatedEntity:Concept AND ${isVisibleConcept("relatedEntity", "rs")}) OR (relatedEntity:Archive AND ${isVisibleArchive("relatedEntity", "parent", "edge")})

        RETURN collect(
            DISTINCT CASE
                WHEN relationship IS NULL THEN null
                ELSE {
                    id: elementId(relationship),
                    type: type(relationship),

                    source: {
                        id: startNode(relationship).id,
                        entityType: CASE
                            WHEN "Concept" IN labels(startNode(relationship))
                                THEN "CONCEPT"
                            ELSE "ARCHIVE"
                        END
                    },

                    target: {
                        id: endNode(relationship).id,
                        entityType: CASE
                            WHEN "Concept" IN labels(endNode(relationship))
                                THEN "CONCEPT"
                            ELSE "ARCHIVE"
                        END
                    },

                    propertyMap: properties(relationship)
                }
            END
        ) AS relationshipList
    }

    CALL (concept) {
        OPTIONAL MATCH (concept)-[:HAS_CONCEPT]-(archive:Archive) WHERE ${isVisibleArchive("archive", "p", "r")}

        RETURN collect(DISTINCT archive.id) AS archiveIdList
    }

    RETURN
        concept.id AS conceptId,
        statementList,
        relationshipList,
        archiveIdList
`;
