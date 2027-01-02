import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { uniqueArray } from "#app/utils/array.js";
import { normalizeNeo4jInteger } from "#app/utils/neo4j.js";

import { query } from "./candidates.cypher.js";
import {
    type CandidateRequest,
    CandidateResponseSchema,
} from "./candidates.schema.js";

const CandidateQueryResultSchema = z.object({
    targetNameList: z.string().nullable().array(),
    candidateListResult: z
        .object({
            id: z.union([z.uuid(), z.literal("ROOT")]),
            existingCount: z.preprocess(
                normalizeNeo4jInteger,
                z.number().int().nonnegative(),
            ),
        })
        .array(),
});

export async function getAttachCandidateList({
    target,
    candidateIdList,
}: CandidateRequest) {
    const choosingParents = "childArchiveIdList" in target;

    const fixedIdList = uniqueArray(
        choosingParents
            ? target.childArchiveIdList
            : [
                  target.parent.type === "ROOT"
                      ? "ROOT"
                      : target.parent.archiveId,
              ],
    );

    const normalizedCandidateIdList = uniqueArray(
        choosingParents ? ["ROOT", ...candidateIdList] : candidateIdList,
    );

    const idList = uniqueArray([...fixedIdList, ...normalizedCandidateIdList]);

    const { records } = await driver.executeQuery(
        query,
        {
            parents: choosingParents,
            fixedIdList,
            candidateIdList: normalizedCandidateIdList,
            idList,
        },
        { database: "neo4j" },
    );

    const record = records[0];

    if (!record) {
        throw new Error("ATTACH_CANDIDATE_QUERY_RESULT_MISSING");
    }

    const result = CandidateQueryResultSchema.parse(record.toObject());

    const targetNameList = result.targetNameList.map((name) => {
        if (name === null) {
            throw new HTTPException(404, {
                message: "ATTACH_TARGET_NOT_FOUND",
            });
        }

        return name;
    });

    return CandidateResponseSchema.parse({
        targetNameList,
        candidateList: result.candidateListResult,
    });
}
