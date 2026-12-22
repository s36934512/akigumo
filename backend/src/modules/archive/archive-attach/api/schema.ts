import { z } from "zod";
import { ArchiveIdListSchema, ArchiveParentSchema } from "#app/modules/archive/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const ArchiveAttachSchema = z
    .strictObject({
        parentList: ArchiveParentSchema.array().min(1),
        childArchiveIdList: ArchiveIdListSchema,
    })
    .refine(({ parentList, childArchiveIdList }) => {
        const parentSet = new Set(
            parentList.map((p) => (p.type === "ROOT" ? "ROOT" : p.archiveId)),
        );
        return (
            parentSet.size === parentList.length &&
            !childArchiveIdList.some((id) => parentSet.has(id))
        );
    }, "不可重複指定 Parent 或加入自身");

export type ArchiveAttach = z.infer<typeof ArchiveAttachSchema>;
export const RequestSchema = z.union([
    ArchiveAttachSchema,
    z
        .strictObject({ parent: ArchiveParentSchema, childArchiveIdList: ArchiveIdListSchema })
        .refine(
            ({ parent, childArchiveIdList }) =>
                parent.type === "ROOT" || !childArchiveIdList.includes(parent.archiveId),
        ),
]);
export const AttachInputSchema = RequestSchema.transform((input) =>
    "parent" in input
        ? { parentList: [input.parent], childArchiveIdList: input.childArchiveIdList }
        : input,
);
export const ResponseSchema = WorkflowResponseSchema;
export const StatusSchema = z.object({ status: z.enum(["PENDING", "SUCCESS", "FAILED"]) });

export const CandidateRequestSchema = z.object({
    target: z.union([
        z.object({ childArchiveIdList: ArchiveIdListSchema }),
        z.object({ parent: ArchiveParentSchema }),
    ]),
    candidateIdList: z.uuid().array(),
});
export const CandidateResponseSchema = z.object({
    targetNameList: z.string().array(),
    candidateList: z
        .object({
            id: z.string(),
            existingCount: z.number().int(),
        })
        .array(),
});
