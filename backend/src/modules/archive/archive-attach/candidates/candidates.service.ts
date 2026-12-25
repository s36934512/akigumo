import type { z } from "zod";
import { driver } from "#app/infrastructure/database/neo4j.js";
import {
    type CandidateRequestSchema,
    CandidateResponseSchema,
} from "./candidates.schema.js";

// Preview only the visible page and retained selections. The worker repeats
// these checks under the graph lock, including paths that Trash can restore.
export async function getAttachCandidateList({
    target,
    candidateIdList,
}: z.infer<typeof CandidateRequestSchema>) {
    const choosingParents = "childArchiveIdList" in target;
    const fixedIdList = choosingParents
        ? target.childArchiveIdList
        : [target.parent.type === "ROOT" ? "ROOT" : target.parent.archiveId];
    const { records } = await driver.executeQuery(
        `
        UNWIND $idList AS id
        CALL (id) {
            MATCH (n:Archive {id:id})
            WHERE (n:Work OR n:Collection OR n:Series)
              AND (NOT EXISTS { MATCH ()-[:CONTAINS]->(n) }
                   OR EXISTS { MATCH ()-[r:CONTAINS]->(n) WHERE r.deletedAt IS NULL })
            RETURN n
            UNION
            MATCH (n:Root {singletonKey:"ROOT"}) WHERE id = "ROOT"
            RETURN n
        }
        WITH collect(n) AS nodeList
        WITH [n IN nodeList WHERE coalesce(n.id,"ROOT") IN $fixedIdList | n] AS fixedList,
             [n IN nodeList WHERE coalesce(n.id,"ROOT") IN $candidateIdList | n] AS candidateList
        CALL (fixedList,candidateList) {
            UNWIND candidateList AS candidate
            UNWIND fixedList AS fixed
            WITH candidate, CASE WHEN $parents THEN candidate ELSE fixed END AS p,
                 CASE WHEN $parents THEN fixed ELSE candidate END AS c
            WHERE (p:Root OR p:Collection OR (p:Series AND c:Work))
              AND NOT EXISTS { MATCH (c)-[:CONTAINS*0..]->(p) }
              AND NOT EXISTS { MATCH (p)-[d:CONTAINS]->(c) WHERE d.deletedAt IS NOT NULL }
            OPTIONAL MATCH (p)-[r:CONTAINS]->(c)
            WITH candidate, count(*) AS validCount, count(r) AS existingCount
            WHERE validCount = size($fixedIdList)
            RETURN collect({id:coalesce(candidate.id,"ROOT"), existingCount:toFloat(existingCount)}) AS candidateListResult
        }
        RETURN [n IN fixedList | coalesce(n.name,n.id,"根目錄")] AS targetNameList, candidateListResult
    `,
        {
            parents: choosingParents,
            fixedIdList,
            candidateIdList: choosingParents
                ? ["ROOT", ...candidateIdList]
                : candidateIdList,
            idList: [...new Set([...fixedIdList, ...candidateIdList, "ROOT"])],
        },
    );
    return CandidateResponseSchema.parse({
        targetNameList: records[0].get("targetNameList"),
        candidateList: records[0].get("candidateListResult"),
    });
}
