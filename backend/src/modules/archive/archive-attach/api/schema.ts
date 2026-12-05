import { ArchivePlacementParentSchema } from "@akigumo/contracts";

import { z } from "zod";

import { WorkflowResponseSchema } from "#app/api/response.js";
import { createFlexibleSchema, type InferFlexible } from "#app/schema/index.js";

export const ArchiveAttachSchema = createFlexibleSchema(
    z.object({
        parent: ArchivePlacementParentSchema,
        childArchiveIdList: z
            .array(z.uuid())
            .min(1)
            .refine(
                (idList) => new Set(idList).size === idList.length,
                "Archive ID 不可重複",
            ),
    }),
);

export type ArchiveAttach = InferFlexible<typeof ArchiveAttachSchema>;

export const RequestSchema = ArchiveAttachSchema.single;

export const ResponseSchema = WorkflowResponseSchema;
