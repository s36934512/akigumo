import { z } from "@hono/zod-openapi";

import { ConceptRegistryOpenapiSchema } from "#app/modules/ontology/schema/index.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const OntologyEditorSchema = ConceptRegistryOpenapiSchema.extend({
    id: z.uuid(),
});

export type OntologyEditor = z.infer<typeof OntologyEditorSchema>;

export const RequestSchema = OntologyEditorSchema;

export const RequestBatchSchema = OntologyEditorSchema.array()
    .min(1)
    .refine(
        (list) => new Set(list.map((item) => item.id)).size === list.length,
        { message: "Concept ID 不可重複" },
    );

export const ResponseSchema = WorkflowResponseSchema;
