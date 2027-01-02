import {
    hasRootLabel,
    isActiveContains,
    isDeletedContains,
    matchRoot,
} from "#app/modules/graph/cypher/archive.js";
import { isCurrentState } from "#app/modules/graph/cypher/state.js";

export const query = `
    UNWIND $idList AS id

    CALL (id) {
        MATCH (n:Archive {id: id})
        WHERE NOT n:Delete
            AND EXISTS {
                MATCH ()-[r:CONTAINS]->(n)
                WHERE ${isActiveContains("r")}
            }
        RETURN n

        UNION

        ${matchRoot("n")}
        WHERE id = "ROOT"
        RETURN n
    }

    WITH collect(DISTINCT n) AS nodeList

    WITH
        [id IN $fixedIdList |
            head([
                n IN nodeList
                WHERE coalesce(n.id, "ROOT") = id
            ])
        ] AS fixedList,
        [n IN nodeList
            WHERE coalesce(n.id, "ROOT") IN $candidateIdList
        ] AS candidateList

    CALL (fixedList, candidateList) {
        UNWIND candidateList AS candidate
        UNWIND fixedList AS fixed

        WITH
            candidate,
            CASE WHEN $parents
                THEN candidate
                ELSE fixed
            END AS p,
            CASE WHEN $parents
                THEN fixed
                ELSE candidate
            END AS c

        WHERE p IS NOT NULL
            AND c IS NOT NULL
            AND (
                ${hasRootLabel("p")}
                OR (p:Archive AND NOT p:FileContainer)
            )
            AND NOT c:Root

            AND NOT EXISTS {
                MATCH path = (c)-[:CONTAINS*0..]->(p)
                WHERE all(
                    rel IN relationships(path)
                    WHERE rel.validToRevision IS NULL
                )
            }

            AND NOT EXISTS {
                MATCH (p)-[d:CONTAINS]->(c)
                WHERE ${isDeletedContains("d")}
                    AND d.validToRevision IS NULL
            }

        WITH candidate,
            count(*) AS validCount,
            sum(
                CASE WHEN EXISTS {
                    MATCH (p)-[r:CONTAINS]->(c)
                    WHERE ${isActiveContains("r")}
                }
                THEN 1 ELSE 0 END
            ) AS existingCount

        WHERE validCount = size($fixedIdList)

        RETURN collect({
            id: coalesce(candidate.id, "ROOT"),
            existingCount: existingCount
        }) AS candidateListResult
    }

    RETURN [
        n IN fixedList |
        CASE
            WHEN n IS NULL THEN null
            WHEN n:Root THEN "根目錄"
            ELSE coalesce(
                head([
                    (n)-[h:HAS_STATE]->(s:EntityState)
                    WHERE ${isCurrentState("h")}
                    | s.name
                ]),
                n.id
            )
        END
    ] AS targetNameList,
    candidateListResult
`;
