import { z } from "zod";

import {
    EntityStateInputSchema,
    StateProjectionSchema,
} from "#app/shared/entity-state.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const RequestSchema = EntityStateInputSchema.array().min(1);

export const ResponseSchema = WorkflowResponseSchema;

export type CreateConceptInput = z.infer<typeof RequestSchema>;

export const ConceptCreatePayloadSchema = z.object({
    itemList: StateProjectionSchema.extend({
        conceptId: z.uuid(),
    })
        .array()
        .min(1),
});
