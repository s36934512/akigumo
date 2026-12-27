import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

import { OntologyEditorSchema } from "../edit/edit.schema.js";

export const RequestBatchSchema = OntologyEditorSchema.array()
    .min(1)
    .refine(
        (list) => new Set(list.map((item) => item.id)).size === list.length,
        { message: "Concept ID 不可重複" },
    );

export const ResponseSchema = WorkflowResponseSchema;
