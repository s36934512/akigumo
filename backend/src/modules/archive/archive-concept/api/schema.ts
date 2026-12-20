import { z } from "zod";

import {
    ConceptAssociationSchema,
    ConceptRegistryOpenapiSchema,
} from "#app/modules/ontology/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const ArchiveConceptSchema = z.object({
    archiveId: z.uuid(),
    ...ConceptAssociationSchema.shape,
});

export type ArchiveConcept = z.infer<typeof ArchiveConceptSchema>;

export const RequestSchema = ArchiveConceptSchema.extend({
    newConceptList: ConceptRegistryOpenapiSchema.array(),
}).array();

export const ResponseSchema = WorkflowResponseSchema;

const idSchema = z.uuid().toLowerCase();
export const BatchRequestSchema = z
    .object({
        changeList: z
            .array(
                z.object({
                    archiveId: idSchema,
                    addConceptIdList: idSchema.array(),
                    removeConceptIdList: idSchema.array(),
                }),
            )
            .min(1),
    })
    .superRefine(({ changeList }, ctx) => {
        const archiveIdSet = new Set<string>();
        for (const [index, change] of changeList.entries()) {
            const addSet = new Set(change.addConceptIdList);
            if (
                archiveIdSet.has(change.archiveId) ||
                !(addSet.size || change.removeConceptIdList.length) ||
                change.removeConceptIdList.some((id) => addSet.has(id))
            ) {
                ctx.addIssue({
                    code: "custom",
                    path: ["changeList", index],
                    message: "Archive 不可重複，關聯變更不得為空或互相衝突",
                });
            }
            archiveIdSet.add(change.archiveId);
        }
    });
