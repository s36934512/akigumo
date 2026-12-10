import type { z } from "zod";

import { PostApiV1OntologyQuery200 } from "#app/shared/api/generated-zod/model";

export const ConceptSchema =
    PostApiV1OntologyQuery200.shape.conceptList.element;

export type Concept = z.infer<typeof ConceptSchema>;

export const ConceptDisplayItemSchema = ConceptSchema.pick({
    id: true,
    name: true,
});

export type ConceptDisplayItem = z.infer<typeof ConceptDisplayItemSchema>;
