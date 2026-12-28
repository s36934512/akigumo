import {
    hasRootLabel,
    isActiveContains,
    isWorkCollectionOrSeries,
    isDeletedContains,
    matchRoot,
} from "#app/modules/graph/cypher/archive.js";

export const query = `
    UNWIND $idList AS id

    CALL (id) {
        MATCH (n:Archive {id:id})
        WHERE ${isWorkCollectionOrSeries("n")}
            AND EXISTS {
                MATCH ()-[r:CONTAINS]->(n)
                WHERE ${isActiveContains("r")}
            }
        RETURN n

        UNION

        ${matchRoot("n")} WHERE id = "ROOT"
        RETURN n
    }

    WITH collect(n) AS nodeList
    WITH [n IN nodeList WHERE coalesce(n.id,"ROOT") IN $fixedIdList | n] AS fixedList,
         [n IN nodeList WHERE coalesce(n.id,"ROOT") IN $candidateIdList | n] AS candidateList
    
    CALL (fixedList,candidateList) {
        UNWIND candidateList AS candidate
        UNWIND fixedList AS fixed

        WITH candidate,
             CASE WHEN $parents THEN candidate ELSE fixed END AS p,
             CASE WHEN $parents THEN fixed ELSE candidate END AS c
        WHERE (${hasRootLabel("p")} OR p:Collection OR (p:Series AND c:Work))
            AND NOT EXISTS { MATCH (c)-[:CONTAINS*0..]->(p) }
            AND NOT EXISTS { MATCH (p)-[d:CONTAINS]->(c) WHERE ${isDeletedContains("d")} }

        OPTIONAL MATCH (p)-[r:CONTAINS]->(c)

        WITH candidate, count(*) AS validCount, count(r) AS existingCount
        WHERE validCount = size($fixedIdList)

        RETURN collect({id:coalesce(candidate.id,"ROOT"), existingCount:toFloat(existingCount)}) AS candidateListResult
    }

    RETURN [n IN fixedList | coalesce(n.name,n.id,"根目錄")] AS targetNameList, candidateListResult
`;
