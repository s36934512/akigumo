import { z } from "zod";

import { uniqueArray } from "#app/utils/array.js";

const idSchema = z.uuid().toLowerCase();

export const ArchiveConceptChangeSchema = z.strictObject({
    archiveId: idSchema,
    addConceptIdList: idSchema.array().transform(uniqueArray),
    removeConceptIdList: idSchema.array().transform(uniqueArray),
});

export const ArchiveConceptChangePayloadSchema = z
    .strictObject({
        changeList: ArchiveConceptChangeSchema.array().min(1),
    })
    .superRefine(({ changeList }, ctx) => {
        const archiveIdSet = new Set<string>();

        for (const [index, change] of changeList.entries()) {
            const addSet = new Set(change.addConceptIdList);

            if (archiveIdSet.has(change.archiveId)) {
                ctx.addIssue({
                    code: "custom",
                    path: ["changeList", index, "archiveId"],
                    message: "Archive 不可重複",
                });
            }

            archiveIdSet.add(change.archiveId);

            if (!addSet.size && !change.removeConceptIdList.length) {
                ctx.addIssue({
                    code: "custom",
                    path: ["changeList", index],
                    message: "關聯變更不得為空",
                });
            }

            if (change.removeConceptIdList.some((id) => addSet.has(id))) {
                ctx.addIssue({
                    code: "custom",
                    path: ["changeList", index, "removeConceptIdList"],
                    message: "不可同時新增與移除相同 Concept",
                });
            }
        }
    });

export type ArchiveConceptChange = z.infer<typeof ArchiveConceptChangeSchema>;

export type ArchiveConceptChangePayload = z.infer<
    typeof ArchiveConceptChangePayloadSchema
>;
