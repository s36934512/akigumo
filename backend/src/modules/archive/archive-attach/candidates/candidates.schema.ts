import { z } from "zod";

import {
    ArchiveIdListSchema,
    ArchiveParentSchema,
} from "#app/modules/archive/schema/index.js";

export const CandidateRequestSchema = z.object({
    target: z.union([
        z.object({ childArchiveIdList: ArchiveIdListSchema }),
        z.object({ parent: ArchiveParentSchema }),
    ]),
    candidateIdList: z.uuid().array(),
});
export type CandidateRequest = z.infer<typeof CandidateRequestSchema>;

export const CandidateResponseSchema = z.object({
    targetNameList: z.string().array(),
    candidateList: z
        .object({
            id: z.string(),
            existingCount: z.number().int(),
        })
        .array(),
});
