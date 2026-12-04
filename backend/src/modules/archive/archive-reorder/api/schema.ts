import { ArchivePlacementParentSchema } from "@akigumo/contracts";

import { z } from "zod";

import { WorkflowResponseSchema } from "#app/api/response.js";
import { createFlexibleSchema, type InferFlexible } from "#app/schema/index.js";

export const ArchiveReorderSchema = createFlexibleSchema(
    z.object({
        parent: ArchivePlacementParentSchema,
        orderedArchiveIdList: z
            .array(z.uuid())
            .min(1)
            .refine(
                (idList) => new Set(idList).size === idList.length,
                "Archive ID 不可重複",
            ),
    }),
);

export type ArchiveReorder = InferFlexible<typeof ArchiveReorderSchema>;

export const RequestSchema = ArchiveReorderSchema.single;

export const ResponseSchema = WorkflowResponseSchema;
