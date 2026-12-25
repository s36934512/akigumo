import { driver } from "#app/infrastructure/database/neo4j.js";
import { uniqueArray } from "#app/utils/array.js";

import { query } from "./candidates.cypher.js";
import {
    type CandidateRequest,
    CandidateResponseSchema,
} from "./candidates.schema.js";

// Preview only the visible page and retained selections. The worker repeats
// these checks under the graph lock, including paths that Trash can restore.
export async function getAttachCandidateList({
    target,
    candidateIdList,
}: CandidateRequest) {
    const choosingParents = "childArchiveIdList" in target;
    const fixedIdList = choosingParents
        ? target.childArchiveIdList
        : [target.parent.type === "ROOT" ? "ROOT" : target.parent.archiveId];

    const { records } = await driver.executeQuery(query, {
        parents: choosingParents,
        fixedIdList,
        candidateIdList: choosingParents
            ? ["ROOT", ...candidateIdList]
            : candidateIdList,
        idList: uniqueArray([...fixedIdList, ...candidateIdList, "ROOT"]),
    });

    return CandidateResponseSchema.parse({
        targetNameList: records[0].get("targetNameList"),
        candidateList: records[0].get("candidateListResult"),
    });
}
