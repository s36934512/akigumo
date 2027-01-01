import { z } from "zod";

import { EntityStateInputSchema } from "#app/shared/entity-state.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";
import { uniqueArray } from "#app/utils/array.js";

export const ArchiveConceptSchema = z
    .strictObject({
        archiveId: z.uuid().toLowerCase(),
        conceptIdList: z.uuid().toLowerCase().array().transform(uniqueArray),
        newConceptList: EntityStateInputSchema.array(),
    })
    .refine(
        (item) => item.conceptIdList.length + item.newConceptList.length > 0,
        "關聯不得為空",
    );

export type ArchiveConcept = z.infer<typeof ArchiveConceptSchema>;

export const RequestSchema = ArchiveConceptSchema.array()
    .min(1)
    .refine(
        (list) =>
            new Set(list.map((item) => item.archiveId)).size === list.length,
        "Archive 不可重複",
    );

export const ResponseSchema = WorkflowResponseSchema;
