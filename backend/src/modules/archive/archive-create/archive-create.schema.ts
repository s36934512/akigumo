import { z } from "zod";

import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";
import {
    EntityStateInputSchema,
    StateProjectionSchema,
} from "#app/shared/entity-state.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const RequestSchema = EntityStateInputSchema.extend({
    parentList: ArchiveParentSchema.array()
        .min(1)
        .openapi({ description: "至少一個 Parent" }),
}).refine(
    ({ parentList }) =>
        new Set(
            parentList.map((parent) =>
                parent.type === "ROOT" ? "ROOT" : parent.archiveId,
            ),
        ).size === parentList.length,
    {
        message: "不可重複指定相同的 Parent",
        path: ["parentList"],
    },
);

export const ResponseSchema = WorkflowResponseSchema;

export type CreateArchiveInput = z.infer<typeof RequestSchema>;

export const ArchiveCreatePayloadSchema = StateProjectionSchema.extend({
    archiveId: z.uuid(),
    parentList: ArchiveParentSchema.array().min(1),
});
